// NEXO-CI-OPTIMIZATION-01 — utilidades compartidas por los scripts del CI.
// Sin dependencias externas: solo Node.js y git.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";

/** Versión del algoritmo de huella. Cambiarla invalida todas las evidencias anteriores. */
export const FINGERPRINT_VERSION = "nexo-ci-fingerprint/1";

/** Nombre del artefacto de evidencia que solo publica un Quality Gate completo en GO. */
export const EVIDENCE_PREFIX = "nexo-ci-evidence-";

/** Único workflow cuyas ejecuciones pueden aportar evidencia. */
export const WORKFLOW_PATH = ".github/workflows/website-qa.yml";

/**
 * Lista restrictiva de rutas documentales. Todo lo que no encaje aquí es técnico.
 * - Markdown e imágenes/vídeos de evidencia dentro de docs/.
 * - README.md de la raíz.
 * Quedan fuera a propósito: .json, .sql, .svg de docs/, THIRD_PARTY_NOTICES.md (aviso legal
 * citado por el código), cualquier archivo de src/, public/, tests/, scripts/, .github/,
 * configuración, dependencias, variables de entorno y cualquier enlace simbólico.
 */
const DOC_PATTERNS = [/^docs\/(?:[A-Za-z0-9._ -]+\/)*[A-Za-z0-9._ -]+\.(?:md|png|jpe?g|webp|gif|webm)$/i, /^README\.md$/];

export function isDocPath(path, mode = "100644") {
  if (mode !== "100644") return false; // ni enlaces simbólicos, ni ejecutables, ni submódulos
  if (path.split("/").some(segment => segment === ".." || segment.startsWith("."))) return false;
  return DOC_PATTERNS.some(pattern => pattern.test(path));
}

export function git(args, options = {}) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...options });
}

/** Entradas del árbol de un commit: { mode, type, sha, path }. */
export function treeEntries(rev = "HEAD") {
  const raw = git(["ls-tree", "-r", "-z", "--full-tree", rev]);
  return raw.split("\0").filter(Boolean).map(line => {
    const tab = line.indexOf("\t");
    const [mode, type, sha] = line.slice(0, tab).split(" ");
    return { mode, type, sha, path: line.slice(tab + 1) };
  });
}

/**
 * Huella técnica: SHA-256 de todas las entradas del árbol que NO son documentales
 * (modo, tipo, blob y ruta). Dos árboles con la misma huella solo pueden diferir en
 * archivos de la lista documental.
 */
export function technicalFingerprint(rev = "HEAD") {
  const hash = createHash("sha256").update(FINGERPRINT_VERSION + "\n");
  let technical = 0;
  const docs = {};
  for (const entry of treeEntries(rev)) {
    if (entry.type === "blob" && isDocPath(entry.path, entry.mode)) {
      docs[entry.path] = entry.sha;
      continue;
    }
    technical += 1;
    hash.update(`${entry.mode} ${entry.type} ${entry.sha}\t${entry.path}\0`);
  }
  return { fingerprint: hash.digest("hex"), technicalFiles: technical, docs };
}

/** Rutas bajo docs/ (o README.md) que cita algún archivo técnico versionado. */
export function docReferencesFromTechnicalFiles(rev = "HEAD") {
  const references = new Set();
  const technicalTextFiles = treeEntries(rev)
    .filter(entry => entry.type === "blob" && !isDocPath(entry.path, entry.mode))
    .map(entry => entry.path);
  // git grep sobre el árbol del commit; -I ignora binarios.
  let output = "";
  try {
    output = git(["grep", "-I", "-h", "-o", "-E", "(docs/[A-Za-z0-9._/-]+|README\\.md)", rev, "--", ...technicalTextFiles]);
  } catch (error) {
    if (error.status !== 1) throw error; // 1 = sin coincidencias
  }
  for (const line of output.split("\n")) {
    const match = line.replace(/^[^:]*:/, "").trim(); // git grep <rev> antepone "rev:"
    if (match) references.add(match.replace(/[.,;:)]+$/, ""));
  }
  return [...references];
}

/** ¿El archivo documental está citado (como archivo o como carpeta) por un archivo técnico? */
export function isReferenced(path, references) {
  return references.some(ref => {
    const clean = ref.replace(/\/+$/, "");
    // Una mención genérica de la carpeta («docs/») no cita ningún documento concreto.
    if (clean === "docs") return false;
    return path === clean || path.startsWith(clean + "/");
  });
}

export function setOutput(name, value) {
  const line = `${name}=${String(value).replace(/\r?\n/g, " ")}\n`;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line);
  else process.stdout.write(`[output] ${line}`);
}

export function summary(markdown) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + "\n");
  else process.stdout.write(markdown + "\n");
}
