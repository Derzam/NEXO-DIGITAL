#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — pruebas negativas del Quality Gate (se ejecutan en el job «static»).
// Alimenta quality-gate.mjs con informes sintéticos y comprueba que solo da GO cuando todo
// cuadra, y NO-GO ante omisiones inesperadas, omisiones sin anotación, perfil desactualizado,
// pruebas perdidas o jobs omitidos indebidamente.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { technicalFingerprint } from "./lib.mjs";

const gate = join(dirname(fileURLToPath(import.meta.url)), "quality-gate.mjs");
const fingerprint = technicalFingerprint("HEAD").fingerprint;
const css = "c".repeat(64);
let failed = 0;

const skip = reason => [{ type: "skip", description: reason }];
const t = (project, title, status = "expected", annotations = []) => ({ project, title, status, annotations });

/** Construye un informe JSON de Playwright con un archivo y sus pruebas. */
function report(file, tests) {
  return {
    suites: [{
      title: file, file,
      specs: tests.map(x => ({
        title: x.title, file,
        tests: [{ projectName: x.project, status: x.status, annotations: x.annotations, results: x.status === "skipped" ? [] : [{ status: "passed" }] }],
      })),
    }],
    errors: [],
  };
}

function baseline() {
  const chromium = [
    ...Array.from({ length: 10 }, (_, i) => t("desktop-1440", `accesibilidad WCAG ${i + 1}`)),
    t("desktop-1440", "record a short real-motion browser demonstration"),
    t("desktop-1440", "solo en escritorio"),
    t("mobile-390", "solo en escritorio", "skipped", skip("Comportamiento de escritorio.")),
  ];
  return {
    suites: {
      chromium: chromium,
      firefox: [t("firefox-desktop", "portafolio"), t("firefox-mobile", "matriz de anchos", "skipped", skip("Una vez por motor."))],
      webkit: [t("webkit-desktop", "portafolio"), t("webkit-mobile", "matriz de anchos", "skipped", skip("Una vez por motor."))],
      lab: Array.from({ length: 40 }, () => t("webkit-mobile", "Laboratorio: trazo")),
    },
    profile: {
      chromium: ["mobile-390 › a.spec.ts › solo en escritorio"],
      firefox: ["firefox-mobile › a.spec.ts › matriz de anchos"],
      webkit: ["webkit-mobile › a.spec.ts › matriz de anchos"],
      lab: [],
      condicionales: { chromium: [], firefox: [], webkit: [], lab: [] },
    },
    needs: Object.fromEntries(["classify", "static", "build", "docs-check", "chromium", "firefox", "webkit", "digital-lab"].map(job => [job, { result: "success" }])),
    mode: "full",
    env: {},
    listed: null, // por defecto, el inventario coincide con lo ejecutado
  };
}

function run(label, mutate, expected, mustMention) {
  const scenario = baseline();
  mutate(scenario);
  const dir = mkdtempSync(join(tmpdir(), "nexo-gate-selftest-"));
  for (const sub of ["reports", "lists", "out"]) mkdirSync(join(dir, sub));
  for (const [name, tests] of Object.entries(scenario.suites)) {
    writeFileSync(join(dir, "reports", `${name}.json`), JSON.stringify(report("a.spec.ts", tests)));
    const listed = scenario.listed?.[name] ?? tests;
    writeFileSync(join(dir, "lists", `${name}.json`), JSON.stringify(report("a.spec.ts", listed)));
  }
  writeFileSync(join(dir, "profile.json"), JSON.stringify(scenario.profile));
  writeFileSync(join(dir, "output"), "");
  let stdout = "";
  let code = 0;
  try {
    stdout = execFileSync("node", [gate], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        NEEDS: JSON.stringify(scenario.needs),
        MODE: scenario.mode,
        FINGERPRINT: fingerprint,
        CSS_DIGEST: css,
        REPORTS_DIR: join(dir, "reports"),
        LISTS_DIR: join(dir, "lists"),
        SKIP_PROFILE: join(dir, "profile.json"),
        OUTPUT_DIR: join(dir, "out"),
        GITHUB_OUTPUT: join(dir, "output"),
        GITHUB_SHA: "0".repeat(40),
        ...scenario.env,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    code = error.status;
    stdout = String(error.stdout || "");
  }
  const verdict = (readFileSync(join(dir, "output"), "utf8").match(/verdict=(\S+)/) || [])[1];
  const ok = verdict === expected && (expected === "GO" ? code === 0 : code === 1) && (!mustMention || stdout.includes(mustMention));
  console.log(`${ok ? "✓" : "✗"} ${label} → ${verdict} (código ${code})${mustMention ? ` · «${mustMention}»` : ""}`);
  if (!ok) { failed += 1; console.log(stdout.split("\n").filter(line => line.startsWith("::error::")).join("\n")); }
  rmSync(dir, { recursive: true, force: true });
}

const set = (list, title, project, patch) => {
  const test = list.find(x => x.title === title && x.project === project);
  Object.assign(test, patch);
};

run("todo en orden, omisiones según el perfil", () => {}, "GO");
run("omisión inesperada (fuera del perfil)", s => set(s.suites.firefox, "portafolio", "firefox-desktop", { status: "skipped", annotations: skip("¿Por qué?") }), "NO-GO", "omisiones inesperadas");
run("prueba no ejecutada sin anotación skip (interrupción)", s => set(s.suites.chromium, "solo en escritorio", "mobile-390", { annotations: [] }), "NO-GO", "sin anotación skip");
run("omisión prevista que deja de producirse (perfil desactualizado)", s => set(s.suites.webkit, "matriz de anchos", "webkit-mobile", { status: "expected", annotations: [] }), "NO-GO", "perfil está desactualizado");
run("prueba inventariada que no aparece en los informes (shard perdido)", s => { s.listed = { webkit: [...s.suites.webkit, t("webkit-tablet", "carpetas")] }; }, "NO-GO", "no se ejecutaron");
run("prueba de accesibilidad omitida", s => set(s.suites.chromium, "accesibilidad WCAG 3", "desktop-1440", { status: "skipped", annotations: skip("x") }), "NO-GO", "Accesibilidad");
run("prueba fallida", s => set(s.suites.chromium, "accesibilidad WCAG 1", "desktop-1440", { status: "unexpected" }), "NO-GO", "pruebas fallidas");
run("job de navegador omitido indebidamente en modo completo", s => { s.needs.webkit.result = "skipped"; }, "NO-GO", "WebKit (shards)");
run("job cancelado", s => { s.needs.chromium.result = "cancelled"; }, "NO-GO", "Chromium (shards)");
run("modo documental válido (navegadores omitidos por perfil docs)", s => {
  s.mode = "docs";
  for (const job of ["chromium", "firefox", "webkit", "digital-lab"]) s.needs[job].result = "skipped";
  s.env = { EVIDENCE_RUN_ID: "123", EVIDENCE_CSS_DIGESTS: JSON.stringify({ [css]: "123" }) };
}, "GO");
run("modo documental con un navegador ejecutado (perfil incoherente)", s => {
  s.mode = "docs";
  for (const job of ["firefox", "webkit", "digital-lab"]) s.needs[job].result = "skipped";
  s.env = { EVIDENCE_RUN_ID: "123", EVIDENCE_CSS_DIGESTS: JSON.stringify({ [css]: "123" }) };
}, "NO-GO", "reutiliza evidencia");
run("modo documental sin evidencia", s => {
  s.mode = "docs";
  for (const job of ["chromium", "firefox", "webkit", "digital-lab"]) s.needs[job].result = "skipped";
}, "NO-GO", "sin evidencia verificable");
run("modo desconocido", s => { s.mode = ""; }, "NO-GO", "Modo de validación desconocido");

console.log(failed ? `\n${failed} casos del Quality Gate fallidos` : "\nQuality Gate: todos los casos negativos y positivos en verde");
process.exit(failed ? 1 : 0);
