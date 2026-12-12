#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — sello del artefacto de compilación.
//
//   node scripts/ci/build-manifest.mjs write    → crea .next/nexo-build.json y emite css_digest
//   node scripts/ci/build-manifest.mjs verify   → comprueba que el .next descargado corresponde
//                                                 exactamente al SHA y al run en curso
//
// css_digest: SHA-256 de los CSS generados. Es determinista entre compilaciones del mismo árbol
// (comprobado) y es la única vía por la que un archivo documental puede alterar la compilación:
// Tailwind v4 escanea también los .md del repositorio en busca de clases.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setOutput } from "./lib.mjs";

const NEXT = ".next";
const MANIFEST = join(NEXT, "nexo-build.json");
const command = process.argv[2];

function cssDigest() {
  const dir = join(NEXT, "static", "css");
  const files = existsSync(dir) ? readdirSync(dir).filter(name => name.endsWith(".css")).sort() : [];
  if (!files.length) throw new Error("La compilación no generó CSS en .next/static/css");
  const contents = files.map(name => createHash("sha256").update(readFileSync(join(dir, name))).digest("hex")).sort();
  return createHash("sha256").update(contents.join("\n")).digest("hex");
}

if (command === "write") {
  const manifest = {
    schema: 1,
    sha: process.env.GITHUB_SHA,
    run_id: process.env.GITHUB_RUN_ID,
    run_attempt: process.env.GITHUB_RUN_ATTEMPT,
    build_id: readFileSync(join(NEXT, "BUILD_ID"), "utf8").trim(),
    node: process.version,
    css_digest: cssDigest(),
  };
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  setOutput("css_digest", manifest.css_digest);
  console.log(JSON.stringify(manifest));
} else if (command === "verify") {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  const problems = [];
  if (manifest.sha !== process.env.GITHUB_SHA) problems.push(`SHA ${manifest.sha} ≠ ${process.env.GITHUB_SHA}`);
  if (manifest.run_id !== process.env.GITHUB_RUN_ID) problems.push(`run ${manifest.run_id} ≠ ${process.env.GITHUB_RUN_ID}`);
  if (manifest.build_id !== readFileSync(join(NEXT, "BUILD_ID"), "utf8").trim()) problems.push("BUILD_ID alterado");
  if (manifest.css_digest !== cssDigest()) problems.push("CSS alterado tras la compilación");
  if (manifest.node.split(".")[0] !== process.version.split(".")[0]) problems.push(`Node ${manifest.node} ≠ ${process.version}`);
  if (problems.length) {
    console.error(`::error::El artefacto de compilación no corresponde a este commit: ${problems.join("; ")}`);
    process.exit(1);
  }
  console.log(`Artefacto verificado: ${manifest.sha} · BUILD_ID ${manifest.build_id} · CSS ${manifest.css_digest.slice(0, 12)}`);
} else {
  console.error("Uso: build-manifest.mjs write|verify");
  process.exit(2);
}
