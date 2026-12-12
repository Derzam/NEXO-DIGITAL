#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — Quality Gate (GO / NO-GO).
//
// Entradas (entorno):
//   NEEDS        toJSON(needs) del job, con el resultado de cada job anterior.
//   MODE         modo confirmado por la compilación: full | docs (vacío = desconocido → NO-GO).
//   REPORTS_DIR  carpeta con los JSON fusionados (chromium, firefox, webkit, lab) [solo full].
//   LISTS_DIR    carpeta con los inventarios `playwright test --list` equivalentes [solo full].
//   SKIP_PROFILE perfil de omisiones previstas (por defecto scripts/ci/expected-skips.json).
//   OUTPUT_DIR   carpeta donde se escriben observed-skips.json y gate-result.json.
//
// Principios:
//   - Un job omitido, cancelado o fallido nunca cuenta como PASS.
//   - En modo full se exige además que cada prueba inventariada se haya ejecutado en algún
//     shard (cobertura conservada), sin resultados «unexpected», y que las comprobaciones
//     clave (accesibilidad, vídeo, Laboratorio ×20) estén presentes y en verde.
//   - Omisiones: solo cuentan como previstas las del perfil (test.skip() deliberado por proyecto,
//     con su anotación). Una omisión fuera del perfil, sin anotación (p. ej. por interrupción)
//     o una omisión prevista que deja de producirse da NO-GO.
//   - Las intermitencias (flaky: falló y pasó en el reintento ya existente) no se ocultan:
//     se listan en el resumen y como avisos.
//   - En modo docs solo se acepta GO si la clasificación aportó una evidencia verificada y la
//     compilación confirmó el mismo CSS; los jobs de navegador deben figurar como omitidos.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { setOutput, summary, technicalFingerprint } from "./lib.mjs";

const env = process.env;
const needs = JSON.parse(env.NEEDS || "{}");
const mode = env.MODE || "";
const outputDir = env.OUTPUT_DIR || "quality-gate";
const profile = JSON.parse(readFileSync(env.SKIP_PROFILE || "scripts/ci/expected-skips.json", "utf8"));
const observedSkips = {};
const failures = [];
const warnings = [];
const rows = [];

const result = job => needs[job]?.result ?? "ausente";
function expectJob(job, expected, label) {
  const actual = result(job);
  const ok = actual === expected;
  rows.push(`| ${label} | \`${job}\` | ${actual} | ${ok ? "✅" : "❌"} |`);
  if (!ok) failures.push(`${label}: se esperaba «${expected}» y el job terminó «${actual}»`);
}

/** Aplana un informe JSON de Playwright en una lista de pruebas. */
function flatten(report) {
  const tests = [];
  const walk = (suite, titles) => {
    const here = suite.title && suite.title !== suite.file ? [...titles, suite.title] : titles;
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        tests.push({
          key: `${test.projectName} › ${spec.file} › ${[...here, spec.title].join(" › ")}`,
          title: [...here, spec.title].join(" › "),
          file: spec.file,
          project: test.projectName,
          status: test.status,
          retries: Math.max(0, (test.results || []).length - 1),
          // Una omisión deliberada (test.skip) deja una anotación «skip»; una prueba no
          // ejecutada por interrupción o por un shard caído, no.
          skipAnnotated: [...(test.annotations || []), ...(test.results || []).flatMap(r => r.annotations || [])].some(a => a.type === "skip"),
        });
      }
    }
    for (const child of suite.suites || []) walk(child, here);
  };
  for (const suite of report.suites || []) walk(suite, []);
  return tests;
}

const count = (list, key) => list.reduce((map, item) => map.set(item[key], (map.get(item[key]) || 0) + 1), new Map());

function checkSuite(name, { requireNoRetries = false } = {}) {
  const reportPath = join(env.REPORTS_DIR || "reports", `${name}.json`);
  const listPath = join(env.LISTS_DIR || "lists", `${name}.json`);
  if (!existsSync(reportPath)) { failures.push(`${name}: falta el informe fusionado`); return null; }
  if (!existsSync(listPath)) { failures.push(`${name}: falta el inventario de pruebas`); return null; }
  const report = JSON.parse(readFileSync(reportPath, "utf8"));
  const executed = flatten(report);
  const listed = flatten(JSON.parse(readFileSync(listPath, "utf8")));

  // Cobertura: el multiconjunto de pruebas ejecutadas debe coincidir con el inventario.
  const executedKeys = count(executed, "key");
  const listedKeys = count(listed, "key");
  const missing = [...listedKeys].filter(([key, n]) => (executedKeys.get(key) || 0) < n).map(([key]) => key);
  const extra = [...executedKeys].filter(([key, n]) => (listedKeys.get(key) || 0) < n).map(([key]) => key);
  if (missing.length) failures.push(`${name}: ${missing.length} pruebas inventariadas no se ejecutaron (p. ej. ${missing.slice(0, 3).join(" | ")})`);
  if (extra.length) failures.push(`${name}: ${extra.length} resultados no corresponden al inventario (p. ej. ${extra.slice(0, 3).join(" | ")})`);

  const by = count(executed, "status");
  const unexpected = executed.filter(t => t.status === "unexpected");
  const flaky = executed.filter(t => t.status === "flaky");
  const unknown = executed.filter(t => !["expected", "flaky", "skipped", "unexpected"].includes(t.status));
  if (unexpected.length) failures.push(`${name}: ${unexpected.length} pruebas fallidas (${unexpected.slice(0, 5).map(t => t.key).join(" | ")})`);
  if (unknown.length) failures.push(`${name}: ${unknown.length} pruebas con estado desconocido`);
  if ((report.errors || []).length) failures.push(`${name}: ${(report.errors || []).length} errores globales de Playwright`);
  if (requireNoRetries) {
    const retried = executed.filter(t => t.retries > 0 || t.status === "flaky");
    if (retried.length) failures.push(`${name}: se exige 0 reintentos y ${retried.length} pruebas se reintentaron`);
  }
  for (const test of flaky) warnings.push(`Intermitente en ${name}: ${test.key} (pasó en el reintento)`);

  // Omisiones previstas por perfil frente a omisiones inesperadas.
  const skipped = executed.filter(t => t.status === "skipped");
  observedSkips[name] = skipped.map(t => t.key).sort();
  const required = new Set(profile[name] || []);
  const conditional = new Set(profile.condicionales?.[name] || []);
  const unplanned = skipped.filter(t => !required.has(t.key) && !conditional.has(t.key));
  const unannotated = skipped.filter(t => !t.skipAnnotated);
  const skippedKeys = new Set(skipped.map(t => t.key));
  const stale = [...required].filter(key => !skippedKeys.has(key));
  if (unplanned.length) failures.push(`${name}: ${unplanned.length} omisiones inesperadas, fuera del perfil (${unplanned.slice(0, 5).map(t => t.key).join(" | ")})`);
  if (unannotated.length) failures.push(`${name}: ${unannotated.length} pruebas no ejecutadas sin anotación skip, es decir, no omitidas a propósito (${unannotated.slice(0, 5).map(t => t.key).join(" | ")})`);
  if (stale.length) failures.push(`${name}: ${stale.length} omisiones previstas no se produjeron; el perfil está desactualizado (${stale.slice(0, 5).join(" | ")})`);
  const skipOk = !unplanned.length && !unannotated.length && !stale.length;
  rows.push(`| Omisiones ${name} | ${required.size} previstas por perfil | ${skipped.length - unplanned.length} previstas · ${unplanned.length} inesperadas · ${unannotated.length} sin anotación · ${stale.length} no producidas | ${skipOk ? "✅" : "❌"} |`);

  rows.push(`| Pruebas ${name} | ${listed.length} inventariadas | ${by.get("expected") || 0} ✓ · ${by.get("flaky") || 0} intermitentes · ${by.get("skipped") || 0} omitidas · ${unexpected.length} ✗ | ${missing.length || extra.length || unexpected.length || unknown.length ? "❌" : "✅"} |`);
  return { executed, listed, by, flaky };
}

function requirePassed(suite, label, predicate, minimum) {
  if (!suite) return;
  const matches = suite.executed.filter(predicate);
  const passed = matches.filter(t => t.status === "expected" || t.status === "flaky");
  const ok = matches.length >= minimum && passed.length === matches.length;
  rows.push(`| ${label} | ${matches.length} pruebas | ${passed.length} ejecutadas en verde | ${ok ? "✅" : "❌"} |`);
  if (!ok) failures.push(`${label}: ${passed.length}/${matches.length} en verde (mínimo ${minimum}, ninguna omitida)`);
}

const common = [
  ["classify", "Clasificación de cambios"],
  ["static", "ESLint + TypeScript"],
  ["build", "Compilación de producción"],
  ["docs-check", "Revisión documental"],
];
const browserJobs = [
  ["chromium", "Chromium (shards)"],
  ["firefox", "Firefox (shards)"],
  ["webkit", "WebKit (shards)"],
  ["digital-lab", "Digital Lab ×20 (WebKit móvil)"],
];

rows.push("| Comprobación | Job / alcance | Resultado | Estado |", "|---|---|---|---|");
for (const [job, label] of common) expectJob(job, "success", label);

let suites = {};
if (mode === "full") {
  for (const [job, label] of browserJobs) expectJob(job, "success", label);
  suites.chromium = checkSuite("chromium");
  suites.firefox = checkSuite("firefox");
  suites.webkit = checkSuite("webkit");
  suites.lab = checkSuite("lab", { requireNoRetries: true });
  // Accesibilidad (axe WCAG) y vídeo de movimiento real: viven dentro de la suite Chromium.
  requirePassed(suites.chromium, "Accesibilidad (axe / WCAG) en Chromium", t => /accesib|accessib|wcag|axe/i.test(t.title) && t.status !== "skipped", 10);
  requirePassed(suites.chromium, "Prueba de vídeo (escritorio)", t => /record a short real-motion browser demonstration/.test(t.title) && t.project === "desktop-1440", 1);
  if (suites.lab) {
    const labOk = suites.lab.executed.length === 40 && (suites.lab.by.get("expected") || 0) === 40;
    rows.push(`| Digital Lab ×20 | 40 ejecuciones exigidas | ${suites.lab.by.get("expected") || 0} en verde sin reintentos | ${labOk ? "✅" : "❌"} |`);
    if (!labOk) failures.push(`Digital Lab: se exigen 40/40 en verde sin reintentos (${suites.lab.executed.length} ejecutadas)`);
  }
} else if (mode === "docs") {
  for (const [job, label] of browserJobs) expectJob(job, "skipped", `${label} (reutiliza evidencia)`);
  if (!/^\d+$/.test(env.EVIDENCE_RUN_ID || "")) failures.push("Modo documental sin evidencia verificable");
  let usable = {};
  try { usable = JSON.parse(env.EVIDENCE_CSS_DIGESTS || "{}"); } catch { /* vacío → NO-GO */ }
  if (!/^[0-9a-f]{64}$/.test(env.CSS_DIGEST || "") || usable[env.CSS_DIGEST] !== env.EVIDENCE_RUN_ID) failures.push("Modo documental sin CSS idéntico al de la evidencia");
} else {
  failures.push(`Modo de validación desconocido («${mode}»): la compilación no confirmó cómo validar`);
}

// La huella se recalcula sobre el checkout del gate: debe coincidir con la clasificada.
const local = technicalFingerprint("HEAD");
if (!env.FINGERPRINT || local.fingerprint !== env.FINGERPRINT) failures.push(`Huella técnica inconsistente (${env.FINGERPRINT || "vacía"} ≠ ${local.fingerprint})`);

const verdict = failures.length ? "NO-GO" : "GO";
const lines = [
  `## Quality Gate: ${verdict === "GO" ? "✅ GO" : "❌ NO-GO"}`,
  "",
  `Modo: **${mode || "desconocido"}**${mode === "docs" ? ` — reutiliza la validación completa del [run ${env.EVIDENCE_RUN_ID}](${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.EVIDENCE_RUN_ID}) (misma huella técnica y mismo CSS compilado)` : ""}`,
  `Commit probado: \`${env.GITHUB_SHA}\` · huella técnica \`${env.FINGERPRINT || "?"}\``,
  "",
  ...rows,
];
if (failures.length) lines.push("", "### Motivos del NO-GO", ...failures.map(f => `- ${f}`));
if (warnings.length) lines.push("", `### Intermitencias detectadas (${warnings.length})`, ...warnings.map(w => `- ${w}`));
summary(lines.join("\n") + "\n");
for (const warning of warnings) console.log(`::warning::${warning}`);
for (const failure of failures) console.log(`::error::${failure}`);

setOutput("verdict", verdict);
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "observed-skips.json"), JSON.stringify(observedSkips, null, 2) + "\n");
writeFileSync(join(outputDir, "gate-result.json"), JSON.stringify({ verdict, mode, failures, warnings, sha: env.GITHUB_SHA, run_id: env.GITHUB_RUN_ID, run_attempt: env.GITHUB_RUN_ATTEMPT }, null, 2) + "\n");

/** Id del job «Quality Gate» de este intento, leído de la API (no del propio artefacto). */
async function gateJobId() {
  const api = env.GITHUB_API_URL || "https://api.github.com";
  const response = await fetch(`${api}/repos/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}/attempts/${env.GITHUB_RUN_ATTEMPT}/jobs?per_page=100`, {
    headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { jobs = [] } = await response.json();
  const gates = jobs.filter(job => job.name === "Quality Gate" && job.status === "in_progress");
  if (gates.length !== 1) throw new Error(`se esperaban 1 job Quality Gate en curso y hay ${gates.length}`);
  return gates[0].id;
}

if (verdict === "GO" && mode === "full" && env.GITHUB_RUN_ID) {
  // Evidencia trazable: commit probado (y sus padres, para reconstruir la fusión de un PR),
  // árbol, cabeza del PR, workflow, run, intento y job Quality Gate. La clasificación futura
  // vuelve a comprobar cada dato contra la API y contra los objetos git.
  try {
    const raw = execFileSync("git", ["cat-file", "-p", "HEAD"], { encoding: "utf8" });
    const totals = Object.fromEntries(Object.entries(suites).map(([name, s]) => [name, s ? Object.fromEntries(s.by) : null]));
    const evidence = {
      schema: 2,
      verdict,
      mode,
      fingerprint: env.FINGERPRINT,
      css_digest: env.CSS_DIGEST,
      sha: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
      tree: execFileSync("git", ["rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).trim(),
      parents: raw.split("\n").filter(line => line.startsWith("parent ")).map(line => line.slice(7)),
      head_sha: env.HEAD_SHA,
      event: env.GITHUB_EVENT_NAME,
      workflow_ref: env.GITHUB_WORKFLOW_REF,
      workflow_sha: env.GITHUB_WORKFLOW_SHA,
      run_id: env.GITHUB_RUN_ID,
      run_attempt: env.GITHUB_RUN_ATTEMPT,
      gate_job_id: await gateJobId(),
      created_at: new Date().toISOString(),
      docs: local.docs,
      skips: observedSkips,
      totals,
      flaky: warnings,
    };
    if (evidence.sha !== env.GITHUB_SHA) throw new Error(`el checkout (${evidence.sha}) no es GITHUB_SHA (${env.GITHUB_SHA})`);
    writeFileSync("evidence.json", JSON.stringify(evidence, null, 2) + "\n");
  } catch (error) {
    // Sin trazabilidad completa no se publica evidencia: el próximo commit documental
    // ejecutará el CI completo. El veredicto de esta ejecución no cambia.
    console.log(`::warning::Evidencia no publicada: ${error.message}`);
  }
}
process.exit(verdict === "GO" ? 0 : 1);
