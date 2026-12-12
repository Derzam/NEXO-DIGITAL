#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — clasificación de cambios (fase previa a la compilación).
//
// Resultado (GITHUB_OUTPUT):
//   candidate=full|docs        «docs» solo es una CANDIDATURA: la compilación debe confirmar
//                              después que el CSS generado es idéntico al de la evidencia.
//   fingerprint=<sha256>       huella técnica del árbol probado (ver lib.mjs).
//   evidence_css_digests       JSON {css_digest: run_id} de las evidencias utilizables; reason
//
// Reglas (ante cualquier duda → full):
//   1. workflow_dispatch con force_full, o un PR desde un fork → full.
//   2. Se busca un artefacto «nexo-ci-evidence-<huella>» publicado por un Quality Gate en GO
//      de este mismo workflow, en este mismo repositorio, cuya ejecución terminó en success.
//      La huella cubre todo el árbol probado salvo la lista documental, así que la relación
//      con el último estado técnico validado no depende del último commit sino del contenido
//      completo (incluida la base con la que GitHub fusiona el PR).
//   3. Cada evidencia se vincula al intento final del run, a su job Quality Gate (API) y al
//      commit probado: su árbol se reconstruye desde git y su huella se recalcula aquí.
//   4. Los documentos que difieren de la evidencia no pueden estar citados por archivos técnicos.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import {
  EVIDENCE_PREFIX, WORKFLOW_PATH, docReferencesFromTechnicalFiles, isReferenced, reconstructEvidenceTree,
  setOutput, summary, technicalFingerprint,
} from "./lib.mjs";

const env = process.env;
const api = env.GITHUB_API_URL || "https://api.github.com";
const repo = env.GITHUB_REPOSITORY;
const decision = { candidate: "full", reason: "", evidenceRunId: "", evidenceCss: "" };

async function gh(path, { raw = false } = {}) {
  const response = await fetch(`${api}${path}`, {
    headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`GET ${path} → HTTP ${response.status}`);
  return raw ? Buffer.from(await response.arrayBuffer()) : response.json();
}

async function findEvidence(fingerprint, repoId) {
  const name = EVIDENCE_PREFIX + fingerprint;
  const { artifacts = [] } = await gh(`/repos/${repo}/actions/artifacts?name=${encodeURIComponent(name)}&per_page=30`);
  const rejected = [];
  const accepted = [];
  for (const artifact of artifacts.sort((a, b) => b.id - a.id)) {
    if (accepted.length >= 5) break;
    const run = artifact.workflow_run || {};
    const why = [];
    if (artifact.expired) why.push("caducado");
    if (artifact.name !== name) why.push("nombre distinto");
    if (run.repository_id !== repoId) why.push("otro repositorio");
    if (run.head_repository_id !== repoId) why.push("rama de un fork");
    if (String(run.id) === env.GITHUB_RUN_ID) why.push("es esta misma ejecución");
    if (why.length) { rejected.push(`${artifact.id}: ${why.join(", ")}`); continue; }

    const details = await gh(`/repos/${repo}/actions/runs/${run.id}`);
    if (details.path?.split("@")[0] !== WORKFLOW_PATH) why.push(`workflow ${details.path}`);
    if (!["pull_request", "workflow_dispatch"].includes(details.event)) why.push(`evento ${details.event}`);
    if (details.status !== "completed" || details.conclusion !== "success") why.push(`ejecución ${details.status}/${details.conclusion}`);
    if (why.length) { rejected.push(`${artifact.id} (run ${run.id}): ${why.join(", ")}`); continue; }

    let evidence;
    try {
      const dir = mkdtempSync(join(tmpdir(), "nexo-evidence-"));
      writeFileSync(join(dir, "evidence.zip"), await gh(`/repos/${repo}/actions/artifacts/${artifact.id}/zip`, { raw: true }));
      execFileSync("unzip", ["-q", "-o", join(dir, "evidence.zip"), "-d", dir]);
      evidence = JSON.parse(readFileSync(join(dir, "evidence.json"), "utf8"));
    } catch (error) {
      rejected.push(`${artifact.id} (run ${run.id}): artefacto ilegible (${error.message})`);
      continue;
    }
    // 1. Contenido declarado.
    if (evidence.schema !== 2) why.push(`esquema ${evidence.schema} sin trazabilidad completa`);
    if (evidence.fingerprint !== fingerprint) why.push("huella distinta en el contenido");
    if (evidence.mode !== "full" || evidence.verdict !== "GO") why.push(`modo ${evidence.mode}/${evidence.verdict}`);
    if (!/^[0-9a-f]{64}$/.test(evidence.css_digest || "")) why.push("sin huella de CSS");
    // 2. Vínculo con la ejecución y con el intento que terminó en success.
    if (String(evidence.run_id) !== String(details.id)) why.push("run_id no coincide");
    if (String(evidence.run_attempt) !== String(details.run_attempt)) why.push(`intento ${evidence.run_attempt} ≠ intento final ${details.run_attempt}`);
    if (evidence.head_sha !== details.head_sha) why.push("la cabeza probada no es la de la ejecución");
    if (evidence.event !== details.event) why.push("evento distinto");
    if (details.event === "workflow_dispatch" && evidence.sha !== details.head_sha) why.push("en una ejecución manual el commit probado debe ser la cabeza");
    if (why.length) { rejected.push(`${artifact.id} (run ${run.id}): ${why.join(", ")}`); continue; }
    // 3. Vínculo con el job Quality Gate de ese intento.
    try {
      const job = await gh(`/repos/${repo}/actions/jobs/${encodeURIComponent(evidence.gate_job_id)}`);
      if (job.name !== "Quality Gate") why.push(`el job ${job.id} es «${job.name}»`);
      if (String(job.run_id) !== String(details.id) || String(job.run_attempt) !== String(details.run_attempt)) why.push("el job Quality Gate es de otra ejecución o de otro intento");
      if (job.status !== "completed" || job.conclusion !== "success") why.push(`Quality Gate ${job.status}/${job.conclusion}`);
      if (job.head_sha !== details.head_sha) why.push("el job Quality Gate probó otra cabeza");
    } catch (error) {
      why.push(`job Quality Gate no verificable (${error.message})`);
    }
    // 4. Vínculo con el commit probado: se reconstruye su árbol desde git y se recalcula la huella.
    if (!why.length) {
      try {
        const { tree, how } = reconstructEvidenceTree(evidence);
        if (tree !== evidence.tree) why.push(`el árbol reconstruido (${how}) no coincide con el declarado`);
        else {
          const recomputed = technicalFingerprint(tree);
          if (recomputed.fingerprint !== fingerprint) why.push("la huella recalculada del commit probado no coincide");
          evidence.docs = recomputed.docs; // los documentos de la evidencia salen de git, no del artefacto
          evidence.verifiedHow = how;
        }
      } catch (error) {
        why.push(`commit probado no verificable (${error.message})`);
      }
    }
    if (why.length) { rejected.push(`${artifact.id} (run ${run.id}): ${why.join(", ")}`); continue; }
    accepted.push({ run: details, evidence });
  }
  return { accepted, rejected };
}

async function main() {
  const { fingerprint, technicalFiles, docs } = technicalFingerprint("HEAD");
  setOutput("fingerprint", fingerprint);
  const lines = [`### Clasificación de cambios`, "", `- Huella técnica: \`${fingerprint}\` (${technicalFiles} archivos técnicos, ${Object.keys(docs).length} documentales)`];

  if (env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.FORCE_FULL === "true") {
    decision.reason = "ejecución manual con force_full";
  } else if (env.GITHUB_EVENT_NAME === "pull_request" && env.PR_HEAD_REPO !== repo) {
    decision.reason = "PR desde un fork: nunca se reutiliza evidencia";
  } else if (!["pull_request", "workflow_dispatch"].includes(env.GITHUB_EVENT_NAME)) {
    decision.reason = `evento ${env.GITHUB_EVENT_NAME}`;
  } else {
    const repoInfo = await gh(`/repos/${repo}`);
    const { accepted, rejected } = await findEvidence(fingerprint, repoInfo.id);
    for (const item of rejected) lines.push(`- Evidencia descartada ${item}`);
    if (!accepted.length) {
      decision.reason = "no hay evidencia de un CI completo en GO para este contenido técnico";
    } else {
      // Puede haber varias evidencias con la misma huella técnica (distintas versiones de los
      // documentos, p. ej. al revertir uno). Vale cualquiera cuyo CSS coincida después.
      const references = docReferencesFromTechnicalFiles("HEAD");
      const usable = {};
      for (const { run, evidence } of accepted) {
        const changedDocs = Object.keys({ ...docs, ...evidence.docs }).filter(path => docs[path] !== evidence.docs?.[path]).sort();
        const referenced = changedDocs.filter(path => isReferenced(path, references));
        lines.push(`- Evidencia: [run ${run.id}](${run.html_url}), intento ${evidence.run_attempt}, job Quality Gate ${evidence.gate_job_id}, commit probado \`${evidence.sha}\` verificado por ${evidence.verifiedHow} (${evidence.created_at}); documentos distintos: ${changedDocs.length ? changedDocs.map(p => `\`${p}\``).join(", ") : "ninguno"}${referenced.length ? ` — descartada, documentos citados por archivos técnicos: ${referenced.join(", ")}` : ""}`);
        if (!referenced.length && !usable[evidence.css_digest]) usable[evidence.css_digest] = String(run.id);
      }
      if (!Object.keys(usable).length) {
        decision.reason = "los documentos cambiados están citados por archivos técnicos";
      } else {
        decision.candidate = "docs";
        decision.reason = `mismo contenido técnico que ${Object.values(usable).map(id => `el run ${id}`).join(" / ")}, validado en GO`;
        decision.evidenceRunId = Object.values(usable)[0];
        decision.evidenceCss = JSON.stringify(usable);
      }
    }
  }

  setOutput("candidate", decision.candidate);
  setOutput("reason", decision.reason);
  setOutput("evidence_run_id", decision.evidenceRunId);
  setOutput("evidence_css_digests", decision.evidenceCss);
  lines.push(`- **Candidatura: ${decision.candidate}** — ${decision.reason}`);
  if (decision.candidate === "docs") lines.push(`- Pendiente: la compilación debe producir exactamente el mismo CSS que la evidencia.`);
  summary(lines.join("\n") + "\n");
  if (process.env.GITHUB_STEP_SUMMARY) console.log(lines.join("\n"));
}

main().catch(error => {
  // Cualquier error (API, red, artefacto ilegible) degrada a CI completo; nunca a «docs».
  console.error(`::warning::Clasificación degradada a CI completo: ${error.message}`);
  try { setOutput("fingerprint", technicalFingerprint("HEAD").fingerprint); } catch { /* el gate dará NO-GO */ }
  setOutput("candidate", "full");
  setOutput("reason", `error de clasificación (${error.message}); se ejecuta todo`);
  setOutput("evidence_run_id", "");
  setOutput("evidence_css_digests", "");
});
