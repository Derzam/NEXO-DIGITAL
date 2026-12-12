#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — decisión final del modo de validación, tras compilar.
// «docs» solo si la clasificación lo propuso y el CSS recién compilado coincide exactamente con
// el de alguna evidencia utilizable. En cualquier otro caso, «full».
import { setOutput, summary } from "./lib.mjs";

const { CANDIDATE, REASON, CSS_DIGEST, EVIDENCE_CSS_DIGESTS } = process.env;
let usable = {};
try { usable = JSON.parse(EVIDENCE_CSS_DIGESTS || "{}"); } catch { usable = {}; }

let mode = "full";
let evidenceRunId = "";
let why = REASON || "sin clasificación";
if (CANDIDATE === "docs") {
  if (/^[0-9a-f]{64}$/.test(CSS_DIGEST || "") && /^\d+$/.test(usable[CSS_DIGEST] || "")) {
    mode = "docs";
    evidenceRunId = usable[CSS_DIGEST];
    why = `mismo contenido técnico y mismo CSS compilado que el run ${evidenceRunId}`;
  } else {
    why = "los documentos cambian el CSS compilado (Tailwind los escanea): validación completa";
  }
}
setOutput("mode", mode);
setOutput("evidence_run_id", evidenceRunId);
summary(`### Modo de validación: ${mode}\n\n${why}\n`);
console.log(`Modo: ${mode} — ${why}`);
