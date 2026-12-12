#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — autocomprobación de la clasificación (se ejecuta en el job «static»).
// Crea un repositorio git temporal, valida un estado técnico y comprueba que solo los cambios
// de la lista documental conservan la huella. Cualquier otro cambio debe forzar el CI completo.
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { isDocPath, isReferenced, reconstructEvidenceTree, technicalFingerprint, docReferencesFromTechnicalFiles } from "./lib.mjs";

let failed = 0;
const check = (label, condition) => {
  console.log(`${condition ? "✓" : "✗"} ${label}`);
  if (!condition) failed += 1;
};

// 1. Lista documental restrictiva.
const docs = ["docs/INFORME.md", "docs/evidence/x/captura.png", "docs/evidence/a.webm", "README.md", "docs/qa/b.JPG"];
const technical = [
  "src/app/page.tsx", "public/images/a.webp", "tests/e2e/a.spec.ts", "scripts/ci/lib.mjs", ".github/workflows/website-qa.yml",
  "package.json", "package-lock.json", "next.config.ts", "playwright.config.ts", ".env.example", "docs/CANDIDATE-MANIFEST.json",
  "docs/schema.sql", "docs/logo.svg", "THIRD_PARTY_NOTICES.md", "src/README.md", "docs/../src/a.md", "docs/.hidden.md",
  "tests/README.md", "public/docs/a.md", "docs/script.mjs", "docs/a.md.ts",
];
for (const path of docs) check(`documental: ${path}`, isDocPath(path));
for (const path of technical) check(`técnico: ${path}`, !isDocPath(path));
check("enlace simbólico en docs/ es técnico", !isDocPath("docs/a.md", "120000"));
check("ejecutable en docs/ es técnico", !isDocPath("docs/a.md", "100755"));
check("referencia a carpeta cubre sus archivos", isReferenced("docs/evidence/v4-1/runtime/a.png", ["docs/evidence/v4-1/runtime"]));
check("la mención genérica «docs/» no cita ningún documento", !isReferenced("docs/NUEVO.md", ["docs/", "docs"]));
check("referencia no cubre prefijos parciales", !isReferenced("docs/evidence/v4-10/a.png", ["docs/evidence/v4-1"]));

// 2. Huella sobre un repositorio real.
const root = mkdtempSync(join(tmpdir(), "nexo-ci-selftest-"));
const cwd = process.cwd();
process.chdir(root);
const { execFileSync } = await import("node:child_process");
const sh = (...args) => execFileSync("git", args, { stdio: "pipe" });
const write = (path, content) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, content); };
sh("init", "-q"); sh("config", "user.email", "ci@example.invalid"); sh("config", "user.name", "CI");
write("src/app/page.tsx", "export default 1;\n");
write("docs/INFORME.md", "# Informe\n");
write("README.md", "# Nexo\n");
write("package.json", "{}\n");
write("tests/e2e/a.spec.ts", "// a\n");
write("src/notes.ts", "// ver docs/evidence/runtime\n");
sh("add", "-A"); sh("commit", "-qm", "base");
const validated = technicalFingerprint("HEAD").fingerprint;

const scenario = (label, mutate, expectSame) => {
  sh("checkout", "-q", "-B", "s", "HEAD@{0}");
  mutate();
  sh("add", "-A"); sh("commit", "-qm", label, "--allow-empty");
  const same = technicalFingerprint("HEAD").fingerprint === validated;
  check(`${label} → ${expectSame ? "puede reutilizar evidencia" : "CI completo"}`, same === expectSame);
  sh("reset", "-q", "--hard", "HEAD~1");
};
scenario("solo documentación (docs/*.md)", () => write("docs/INFORME.md", "# Informe v2\n"), true);
scenario("nueva evidencia en docs/ (png)", () => write("docs/evidence/n.png", "x"), true);
scenario("README.md", () => write("README.md", "# Nexo 2\n"), true);
scenario("código fuente", () => write("src/app/page.tsx", "export default 2;\n"), false);
scenario("dependencias", () => write("package.json", '{"a":1}\n'), false);
scenario("configuración", () => write("next.config.ts", "export default {};\n"), false);
scenario("pruebas", () => write("tests/e2e/a.spec.ts", "// b\n"), false);
scenario("workflow", () => write(".github/workflows/website-qa.yml", "name: x\n"), false);
scenario("recurso público", () => write("public/a.webp", "x"), false);
scenario("variables de entorno de ejemplo", () => write(".env.example", "A=1\n"), false);
scenario("JSON dentro de docs/", () => write("docs/meta.json", "{}\n"), false);
scenario("documentación + código en el mismo cambio", () => { write("docs/INFORME.md", "# v3\n"); write("src/app/page.tsx", "export default 3;\n"); }, false);
scenario("borrado de un archivo técnico", () => rmSync("tests/e2e/a.spec.ts"), false);
scenario("enlace simbólico con nombre .md en docs/", () => symlinkSync("../src/app/page.tsx", "docs/link.md"), false);
check("documentos citados por archivos técnicos se detectan", docReferencesFromTechnicalFiles("HEAD").includes("docs/evidence/runtime"));

// 3. Trazabilidad: reconstrucción del árbol probado por una evidencia.
const rev = r => execFileSync("git", ["rev-parse", r], { encoding: "utf8" }).trim();
sh("checkout", "-q", "-B", "main-sim");
const base = rev("HEAD");
sh("checkout", "-q", "-b", "pr-sim");
write("src/app/page.tsx", "export default 10;\n"); sh("add", "-A"); sh("commit", "-qm", "pr");
const head = rev("HEAD");
sh("checkout", "-q", "main-sim");
write("docs/OTRO.md", "# base avanza\n"); sh("add", "-A"); sh("commit", "-qm", "base avanza");
const baseTip = rev("HEAD");
sh("checkout", "-q", "--detach", baseTip);
sh("merge", "-q", "--no-ff", "-m", "merge", head);
const merge = rev("HEAD"); const mergeTree = rev("HEAD^{tree}");
const ok = (label, fn) => { try { check(label, fn()); } catch (error) { check(`${label} (${error.message})`, false); } };
const throws = (label, fn) => { try { fn(); check(label, false); } catch { check(label, true); } };
ok("evidencia con commit probado disponible → mismo árbol", () => reconstructEvidenceTree({ sha: merge, parents: [baseTip, head] }).tree === mergeTree);
throws("padres declarados distintos de los reales → rechazada", () => reconstructEvidenceTree({ sha: merge, parents: [base, head] }));
sh("checkout", "-q", "main-sim");
execFileSync("git", ["-c", "gc.reflogExpire=now", "reflog", "expire", "--expire=now", "--all"], { stdio: "pipe" });
execFileSync("git", ["gc", "-q", "--prune=now"], { stdio: "pipe" });
throws("el commit de fusión ya no existe", () => execFileSync("git", ["cat-file", "-e", `${merge}^{commit}`], { stdio: "pipe" }));
ok("commit de fusión desaparecido → se reconstruye desde base y cabeza", () => reconstructEvidenceTree({ sha: merge, parents: [baseTip, head] }).tree === mergeTree);
ok("la huella del árbol reconstruido coincide con la del commit probado", () => technicalFingerprint(mergeTree).fingerprint === technicalFingerprint(reconstructEvidenceTree({ sha: merge, parents: [baseTip, head] }).tree).fingerprint);
throws("sin commit ni dos padres → no verificable", () => reconstructEvidenceTree({ sha: merge, parents: [head] }));
throws("commit mal formado → no verificable", () => reconstructEvidenceTree({ sha: "123", parents: [] }));

process.chdir(cwd);
rmSync(root, { recursive: true, force: true });
console.log(failed ? `\n${failed} comprobaciones fallidas` : "\nClasificación: todas las comprobaciones en verde");
process.exit(failed ? 1 : 0);
