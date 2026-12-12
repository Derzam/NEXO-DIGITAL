#!/usr/bin/env node
// NEXO-CI-OPTIMIZATION-01 — autocomprobación de la clasificación (se ejecuta en el job «static»).
// Crea un repositorio git temporal, valida un estado técnico y comprueba que solo los cambios
// de la lista documental conservan la huella. Cualquier otro cambio debe forzar el CI completo.
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { isDocPath, isReferenced, technicalFingerprint, docReferencesFromTechnicalFiles } from "./lib.mjs";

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

process.chdir(cwd);
rmSync(root, { recursive: true, force: true });
console.log(failed ? `\n${failed} comprobaciones fallidas` : "\nClasificación: todas las comprobaciones en verde");
process.exit(failed ? 1 : 0);
