#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — revisión documental (se ejecuta siempre; es barata).
// Revisa los archivos documentales que cambian respecto a la base:
//   - Markdown en UTF-8 válido, sin marcadores de conflicto ni secretos evidentes.
//   - Imágenes/vídeos con una firma de formato coherente con su extensión y ≤ 15 MB.
// No sustituye a ninguna prueba técnica: en modo full corre junto a todas ellas.
import { readFileSync, statSync } from "node:fs";
import { git, isDocPath, summary } from "./lib.mjs";

const base = process.env.BASE_REF;
if (!base) { console.error("::error::BASE_REF no definido"); process.exit(2); }
const mergeBase = git(["merge-base", base, "HEAD"]).trim();
const changed = git(["diff", "--name-only", "--diff-filter=AMR", "-z", mergeBase, "HEAD"]).split("\0").filter(Boolean);
const docs = changed.filter(path => {
  const mode = git(["ls-tree", "HEAD", "--", path]).split(" ")[0];
  return isDocPath(path, mode);
});

const SECRET_PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "clave privada"],
  [/\bsb_secret_[A-Za-z0-9_-]{10,}/, "clave secreta de Supabase"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, "JWT"],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, "token de GitHub"],
  [/\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}/, "clave de API"],
  [/\bAKIA[0-9A-Z]{16}\b/, "clave de AWS"],
];
const SIGNATURES = {
  png: buf => buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: buf => buf[0] === 0xff && buf[1] === 0xd8,
  jpeg: buf => buf[0] === 0xff && buf[1] === 0xd8,
  gif: buf => buf.subarray(0, 4).toString("latin1") === "GIF8",
  webp: buf => buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP",
  webm: buf => buf.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])),
};

const problems = [];
for (const path of docs) {
  const ext = path.split(".").pop().toLowerCase();
  const buf = readFileSync(path);
  if (ext === "md") {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    if (text.includes("�")) problems.push(`${path}: no es UTF-8 válido`);
    if (/^(<{7}|={7}|>{7})( |$)/m.test(text)) problems.push(`${path}: marcadores de conflicto de fusión`);
    for (const [pattern, label] of SECRET_PATTERNS) if (pattern.test(text)) problems.push(`${path}: posible ${label}`);
  } else {
    if (!SIGNATURES[ext]?.(buf)) problems.push(`${path}: el contenido no corresponde a .${ext}`);
    if (statSync(path).size > 15 * 1024 * 1024) problems.push(`${path}: supera 15 MB`);
  }
}

summary([
  "### Revisión documental",
  "",
  `- Archivos cambiados respecto a \`${base}\`: ${changed.length} (documentales: ${docs.length})`,
  ...(problems.length ? problems.map(p => `- ❌ ${p}`) : ["- ✅ Sin incidencias"]),
  "",
].join("\n"));
for (const problem of problems) console.log(`::error::${problem}`);
process.exit(problems.length ? 1 : 0);
