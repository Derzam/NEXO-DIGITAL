# NEXO-CI-OPTIMIZATION-01: CI inteligente

Rama `feat/nds-ci-optimization-01`, sobre `main` en `0256038` (PR #35, #36 y #37 ya fusionados).
Este cambio no toca la web: solo afecta a `.github/` y a `scripts/ci/`, además de este informe.
Las pruebas, sus tolerancias y sus reintentos siguen exactamente igual.

## 1. Resumen

| | Antes | Después |
|---|---|---|
| Tiempo de espera de un PR técnico (reloj) | **22,8 min** (mediana histórica 22,2) | **~10 min** (9,2 · 9,6 · 10,1 · 10,4 · 10,6) → **−55 %** |
| Commit solo de documentación sobre código ya validado | 22,8 min y 51 min de runner (CI completo) | **1,1 min y 1,6 min de runner** (−95 %), con evidencia enlazada |
| Minutos de runner por PR técnico | 51 | 68–73 (**+35 %**, por la preparación de 15 jobs) |
| Pruebas ejecutadas | 1.272 | 1.272 (el gate verifica el inventario completo) |
| Intermitencias | invisibles (check verde) | listadas en el Quality Gate en cada ejecución |
| Push nuevo con CI activo | las dos ejecuciones siguen hasta el final | la obsoleta se cancela |

El repositorio es público, así que los minutos de los runners estándar no se facturan. Aun así,
el aumento de minutos de runner se explica en §6.

## 2. Arquitectura

**Antes:** había dos workflows independientes, sin un resultado común.

```
Website QA            npm ci → lint → tsc → build → Chromium (732 pruebas, 2 workers)       ~17 min
Portfolio cross-b.    [filtro de rutas] npm ci → build → Firefox ‖ WebKit + Lab ×20           ~23 min
```

**Después:** un solo workflow, `Website QA`, con un Quality Gate al final.

```
classify ──── build (una vez, sellado) ─┬─ Chromium 3 shards ──────────┐
static (ESLint + TS + autotest) ────────┼─ Firefox 2 shards ───────────┤
docs-check ─────────────────────────────┼─ WebKit 6 shards × 1 worker ─┼─ Quality Gate (GO / NO-GO)
                                        └─ Digital Lab ×20 sin reintentos┘
```

- `Portfolio cross-browser` pasa a lanzarse solo a mano (`workflow_dispatch`): sirve para diagnósticos y como vía de rollback.
- Firefox y WebKit se ejecutan en **todos** los PR técnicos. Antes dependían de un filtro de rutas que dejaba fuera, por ejemplo, los componentes de `src/components/ui`. La cobertura sube.

## 3. Auditoría de partida (fase 1)

Datos de 7 ejecuciones verdes comparables (PR #34 y #35) y de la línea base nueva (`86458c4`, PR #37):

| Paso | Chromium | Firefox | WebKit |
|---|---|---|---|
| npm ci | 9–15 s | 10–14 s | 9–15 s |
| Compilación (repetida en cada job) | 28–44 s | 30–35 s | 29–44 s |
| Instalación del navegador + apt | 14–39 s | 40–**477** s | 28–75 s |
| Pruebas | 900–1.240 s | 400–430 s | 975–1.320 s + Lab 150–190 s |

- **Ruta crítica:** las pruebas de WebKit (~17 min) más la preparación. La compilación y las dependencias pesan poco (<2 min). Por eso la palanca principal es repartir las pruebas, y las cachés solo recortan la cola.
- **Spec más costosas** (segundos de prueba): en Chromium, `nexo-assistant` (412) y `nexo-v6-p4-folders` (364). En WebKit, `nexo-v6-prototype` (597), `nexo-v6-p4-folders` (451) y `nexo-assistant` (420).
- **Commits solo de documentación** que lanzaron el CI completo: `58f83da`, `5a9e30b` y `752ee8c`, unos 50 minutos de runner cada uno.
- **Protección de `main`:** no tiene reglas ni checks requeridos (`Branch not protected`, sin rulesets). No he cambiado nada.
- **Vercel:** despliega por su integración con GitHub, no desde Actions. No hay `vercel.json`. Ningún cambio del CI le afecta.
- **Hallazgo clave:** Tailwind v4 escanea también los `.md` del repositorio (docs/ y la raíz). Lo comprobé añadiendo a un Markdown una clase de utilidad con el prefijo del proyecto y un sesgo arbitrario de 13°: el CSS compilado cambió. (Por eso este informe no escribe nombres de clase literales.) Por tanto, **un cambio de documentación sí puede alterar el CSS de producción**, y por eso la validación documental exige comprobar el CSS (§4).

## 4. Validación documental segura (fases 2 y 7)

Un cambio solo se valida en modo reducido («docs») si se cumplen **todas** estas condiciones. Si falla cualquiera, se ejecuta el CI completo:

1. **Lista restrictiva** (`scripts/ci/lib.mjs`): solo `docs/**/*.{md,png,jpg,jpeg,webp,gif,webm}` y `README.md`, como archivos normales. Nunca enlaces simbólicos ni ejecutables. Quedan fuera los `.json`, `.sql` y `.svg` de `docs/`, `THIRD_PARTY_NOTICES.md` y todo lo que esté en `src/`, `public/`, `tests/`, `scripts/`, `.github/`, la configuración, las dependencias y `.env*`.
2. **Huella técnica:** SHA-256 de todas las entradas del árbol probado que no están en la lista (modo, blob y ruta). En un PR se calcula sobre el commit de fusión con `main`, así que también cubre los cambios de la base. No se mira el último commit, sino el estado completo comparado con el último estado validado.
3. **Evidencia verificable y trazable** (detalle en §11): el artefacto `nexo-ci-evidence-<huella>` solo lo publica un Quality Gate en GO tras un CI completo. Para aceptarlo, la ejecución debe ser de este repositorio y no de un fork, de `website-qa.yml`, y haber terminado en `success`. Además, la evidencia debe vincularse al intento final de esa ejecución, a su job Quality Gate (comprobado en la API) y al commit probado, cuyo árbol se reconstruye desde git para recalcular la huella. Los PR desde forks nunca reutilizan evidencia.
4. **Documentos no citados:** si algún archivo técnico menciona un documento que cambia (por ejemplo, `docs/evidence/v4-1-motion-enhancement/runtime`, que escribe una prueba), se ejecuta todo.
5. **Mismo CSS compilado:** la compilación se hace siempre, y el modo docs solo se confirma si el SHA-256 de `.next/static/css` es idéntico al de la evidencia. El resto de `.next` no es determinista (manifiestos, ids de server actions); el CSS sí lo es, y es la única vía por la que un documento entra en la compilación.

En modo docs se ejecutan clasificación, ESLint + TypeScript, la compilación y la revisión documental (UTF-8, marcadores de conflicto, secretos evidentes, firmas de imagen). Los jobs de navegador aparecen como *omitidos*, no como verdes, y el resumen del gate enlaza el run cuya validación se reutiliza. Cualquier error del clasificador (API, red, artefacto ilegible) lleva al CI completo, nunca al modo docs.

`scripts/ci/selftest.mjs` se ejecuta en cada CI y hace 45 comprobaciones: 30 de la lista documental, 14 escenarios sobre un repositorio git real (código, dependencias, configuración, pruebas, workflow, recurso público, `.env.example`, JSON en docs/, documentación junto con código, borrado y enlace simbólico `.md`) y la detección de documentos citados.

## 5. Concurrencia, cachés, compilación única, shards y gate (fases 3–8)

- **Concurrencia:** el grupo es `Website QA-pr-<n>` (en ejecuciones manuales, la rama). `cancel-in-progress` actúa en PR y ramas, nunca en `main`. Otros PR tienen su propio grupo.
- **Cachés.** Ninguna es obligatoria: si falta, todo se descarga como antes.
  - npm (`~/.npm`): clave con SO, arquitectura, versión exacta de Node y `package-lock.json`.
  - Navegador de Playwright: clave con SO, arquitectura, distribución, versión exacta de Playwright y navegador.
  - **Paquetes .deb de apt:** misma clave. apt los sigue verificando con los índices firmados. Con caché solo descargó 13,6 de 190 MB, y deja de depender del espejo lento (hubo un caso de 7,5 min a 390 kB/s).
  - `.next/cache`: clave con lockfile, configuración y `src/**`. La compilación pasa de 43 a 18–23 s.
- **Compilación única:** `.next` sin la caché ocupa 2,6 MB comprimido, y subirlo y bajarlo cuesta 1–3 s, frente a 30–45 s de recompilar en cada job. El artefacto lleva `nexo-build.json` con SHA, run, BUILD_ID, Node y huella de CSS. Cada job lo verifica antes de probar y se para si no corresponde a su SHA. Además, todos los navegadores prueban ahora **exactamente el mismo binario**.
- **Shards.** Los workers se mantienen en 2 en Chromium y Firefox, igual que antes.
  - Chromium 3 shards (~5–8 min) y Firefox 2 (~3–4 min).
  - WebKit 6 shards con **1 worker**. Con 2 workers por runner, las pruebas sensibles al tiempo de WebKit (robot, galería, carpetas) fallaron o se reintentaron más (1–5 por ejecución); con 1 worker, 0–2.
  - Digital Lab ×20 en su propio job, con `--retries 0`.
- **Quality Gate (`if: always()`).** Fusiona los informes blob, los compara con el inventario `playwright test --list` y emite GO solo si:
  - todos los jobs aplicables terminan en `success`; en modo docs, los de navegador deben estar `skipped` y la evidencia y el CSS deben coincidir;
  - cada prueba inventariada se ha ejecutado, sin ninguna `unexpected`;
  - cada omisión está en el perfil de omisiones previstas y lleva su anotación `skip`, y todas las omisiones del perfil se han producido (§11);
  - accesibilidad (axe/WCAG, ≥10 pruebas) y la prueba de vídeo de escritorio están en verde;
  - Digital Lab da 40/40 sin reintentos;
  - la huella recalculada coincide con la clasificada.

  Un job cancelado, omitido sin motivo o fallido da NO-GO. Las intermitencias se listan como avisos. Los informes HTML y JSON fusionados se conservan 14 días, y las trazas de fallo por shard también.
- **Seguridad:** `permissions: contents: read` en todo el workflow. Solo `classify` y el Quality Gate añaden `actions: read`: el primero para leer ejecuciones, jobs y artefactos de este repositorio, y el segundo para identificar su propio job. Ningún secreto. Todas las acciones van fijadas por SHA. No se usa `pull_request_target`. `persist-credentials: false`.

## 6. Tiempos y minutos medidos

| Ejecución | Commit | Configuración | Resultado | Reloj | Minutos de runner |
|---|---|---|---|---|---|
| Línea base `86458c4` | main | 2 workflows | ✅ | 22,8 | 51,0 |
| [48868189006](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48868189006) | `5457976` | sin caché, WebKit 3×2 | GO | 16,5 | 67,5 (apt atascado 7,5 min) |
| [48871439638](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48871439638) | `8df6bf6` | WebKit 4×2 | NO-GO: apt 403 de packages.microsoft.com | — | — |
| [48925987121](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48925987121) | `6753b2c` | WebKit 4×2 | NO-GO: colisión del robot ×2 | 10,4 | 64,3 |
| [48927176823](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48927176823) | `6753b2c` | WebKit 4×2 | NO-GO: teclado de la galería ×2 | 9,5 | 58,8 |
| [48929361469](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48929361469) | `29688e3` | WebKit 6×1 | GO (2 intermitentes) | 9,2 | 67,8 |
| [48930302568](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48930302568) | `29688e3` | 6×1, con caché, `force_full` | GO (1 intermitente) | 9,6 | 69,9 |
| [48931872144](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48931872144) | `19aa0bc` | 6×1 (escenario 5) | GO (0 intermitentes) | 10,6 | 73,0 |
| [48932116802](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48932116802) | `3890906` | 6×1 | GO (0 intermitentes) | 10,4 | 68,3 |
| [48934690266](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48934690266) | `2372d20` | 6×1 | GO (2 intermitentes) | 10,1 | 72,0 |
| [48935809655](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48935809655) | `1dd8128` | 6×1 (informe con una clase literal → CSS distinto) | GO (validación completa) | 10,4 | 72,6 |
| [48936821955](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48936821955) | `063ee8c` | 6×1 (versión final del pipeline) | GO (1 intermitente) | 13,7 (shards en cola) | 76,3 |

- **Mejora en reloj:** de 22,8 a ~10 min (−55 %). Los ~10 minutos se reparten así: 1 min de clasificación y compilación, ~1 min de preparación del shard, 6–8 min de pruebas y 0,5 min del gate.
- **Minutos de runner:** de 51 a ~70 (+35 %). Cada uno de los 15 jobs paga ~1 min de arranque, npm ci y navegador. Lo compensa la validación documental: en los PR #34 y #35, 3 de 13 ejecuciones eran solo de documentación, y cada una costó ~50 minutos que ahora serían ~1,6 (§7, escenario 1).
- **Límite de concurrencia:** el workflow lanza 17 jobs, y GitHub permite 20 simultáneos en cuentas gratuitas. Si coinciden dos PR, algunos shards esperan en cola (lo vi con la rama de diagnóstico).

## 7. Resultados por escenario (fase 9)

| # | Escenario | Ejecución | Resultado esperado | Obtenido |
|---|---|---|---|---|
| 1 | Solo documentación sobre código validado (`da2308f`) | [48938084228](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48938084228) | modo docs con evidencia | ✅ «mismo contenido técnico y mismo CSS compilado que el run 48936821955»; navegadores omitidos; GO en 1,1 min |
| 2 | Código fuente (`src/lib/content.ts`) | [48931318556](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48931318556) | completo | ✅ completo |
| 3 | Dependencias (`package.json` + lock) | [48931484136](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48931484136) | completo | ✅ completo |
| 4 | Configuración (`playwright.config.ts`) | [48931689850](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48931689850) | completo | ✅ completo |
| 5 | Pruebas (`tests/e2e/seo.spec.ts`) | [48931872144](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48931872144) | completo | ✅ completo, GO |
| 6 | Workflow | [48932116802](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48932116802) | completo | ✅ completo, GO |
| 7 | Nuevo commit con CI activo | 48931318556 → 48931484136 → 48931689850 | cancelar la obsoleta, NO-GO | ✅ las 3 obsoletas canceladas; su gate dio NO-GO |
| 8 | Con caché | 48930302568 / 48932116802 | aciertos | ✅ npm, navegador, apt (13,6/190 MB) y `.next` (23 s) |
| 9 | Sin caché | 48868189006 | funciona igual | ✅ GO; todo descargado |
| 1b | Documento nuevo con una clase de Tailwind (sesgo de 13°) sobre código validado | [48935651757](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48935651757) | candidatura docs, CSS distinto → completo | ✅ «los documentos cambian el CSS compilado: validación completa» |
| 10 | Fallo intencional (rama de diagnóstico) | [48933269149](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48933269149) | NO-GO sin evidencia | ✅ NO-GO: «chromium: 1 pruebas fallidas (… fallo intencional …)»; no se publicó evidencia |
| 10b | Commit solo documental encima del estado fallido | [48934185802](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48934185802) | completo (no se puede blanquear) | ✅ «no hay evidencia de un CI completo en GO para este contenido técnico» |

**Escenario 1, primer intento ([48935809655](https://github.com/Derzam/NEXO-DIGITAL/actions/runs/48935809655), `1dd8128`):** la primera versión de este informe citaba literalmente la clase de Tailwind del experimento. La clasificación propuso el modo docs, pero la compilación detectó un CSS distinto y ejecutó todo (GO en 10,4 min). El sistema acertó: ese commit documental sí cambiaba el CSS de producción. Después reformulé el informe y añadí que el clasificador acepte cualquier evidencia válida con la misma huella técnica, no solo la más reciente. Así, revertir un documento vuelve a coincidir con una validación anterior. El escenario 1 definitivo (`da2308f`) ya entró en modo docs.

**Fallo propio detectado durante la validación:** el clasificador tomaba la mención genérica `docs/` que aparece en mis propios scripts como si citara todos los documentos. El resultado era que el modo documental nunca se activaba. Fallaba hacia el lado seguro, pero no servía. Está corregido en `2372d20`, con una comprobación nueva en el autotest, y el escenario 1b se repitió después de la corrección. El informe tampoco puede citarse desde el workflow, porque eso lo convertiría en documento «citado» y siempre ejecutaría todo.

Los escenarios 2 a 4, 1b y 10b se cancelaron a propósito una vez la compilación había decidido el modo (2 a 4, al empujar el siguiente). El escenario 5 se dejó completar.

## 8. Intermitencias: qué se ve ahora

El gate muestra las pruebas que fallan y pasan en el reintento que ya existía (`retries: 1`). Antes quedaban ocultas en un check verde. El historial de los workflows antiguos ya tenía de 0 a 2 por ejecución en WebKit, casi siempre la colisión del robot (P4-B §9.8).

He ejecutado el CI antiguo 3 veces sobre el mismo commit, a la misma hora:
- 2 GO sin intermitencias.
- 1 NO-GO: la carrera conocida del «mouse viajero» en `webkit-tablet` falló dos veces.

Es decir, la inestabilidad de WebKit con renderizado por software es anterior a este cambio. Las pruebas afectadas son:
- colisión del robot en móvil y tablet;
- teclado de la galería de servicios en móvil;
- carpetas en móvil;
- anclajes del portafolio;
- regresión rápida al arrancar.

No he tocado ninguna prueba, tolerancia ni reintento. Lo que sí reduje fue la contención de CPU, con un solo worker de WebKit por runner.

## 9. Riesgos residuales

- **Intermitencia de WebKit en CI** (§8): puede dar NO-GO sin una regresión real. Lo correcto entonces es relanzar los jobs fallidos (*Re-run failed jobs*). El intento fallido queda registrado.
- **El workflow lo define el propio PR:** un PR malicioso puede editar `website-qa.yml`, como en cualquier CI con `pull_request`. La evidencia no se puede falsificar desde un fork, pero quien tiene permiso de escritura ya puede cambiar el CI. Hay que revisar los cambios en `.github/` y `scripts/ci/`.
- **Caducidad de la evidencia:** 30 días. Después, un commit documental vuelve a ejecutar todo, que es la opción segura.
- **Quality Gate como check requerido:** `main` no tiene protección. Recomiendo marcar «Quality Gate» como requerido en las reglas de `main`, pero eso necesita tu autorización explícita y no lo he hecho.
- **Límite de 20 jobs simultáneos:** dos PR a la vez alargan la espera.

## 10. Rollback

1. Revertir el commit de fusión de este PR. Vuelven intactos los dos workflows anteriores. Las pruebas y la configuración de Playwright no cambian.
2. Rollback parcial sin revertir: lanzar `Portfolio cross-browser` a mano sobre cualquier rama da la validación Firefox/WebKit de antes.
3. Para forzar el CI completo en un caso concreto: `workflow_dispatch` con `force_full: true`.

## 11. Revisión final: perfil de omisiones y trazabilidad de la evidencia

### 11.1 Omisiones previstas por perfil frente a omisiones inesperadas

Hay dos niveles de perfil:

- **Perfil de jobs.** En modo completo, todos los jobs deben terminar en `success`. En modo docs, los jobs de navegador deben estar `skipped`, con una evidencia verificada y el mismo CSS. Cualquier otra combinación da NO-GO: un navegador omitido en modo completo, un navegador ejecutado en modo docs, un job cancelado o un modo desconocido.
- **Perfil de pruebas** (`scripts/ci/expected-skips.json`). Lista exacta de las pruebas que se omiten a propósito con `test.skip()` en un proyecto concreto: 59 en Chromium, 22 en Firefox, 27 en WebKit y 0 en el Laboratorio. Se obtuvo de 7 ejecuciones GO sobre el `main` actual, que dieron conjuntos idénticos. Las 108 claves existen en el inventario `--list`: 755 − 59 = 696, 234 − 22 = 212 y 351 − 27 = 324, que son las cifras de la línea base.

El Quality Gate da NO-GO si:
- se omite una prueba fuera del perfil (omisión inesperada);
- una prueba no ejecutada carece de la anotación `skip`, que es lo que ocurre con una ejecución interrumpida o con pruebas que nunca llegan a correr;
- una omisión del perfil deja de producirse (perfil desactualizado).

Cada ejecución publica `quality-gate/observed-skips.json` para actualizar el perfil de forma revisable cuando un PR añada o cambie omisiones a propósito. El perfil admite una lista de omisiones `condicionales`, para pruebas que se omiten según el entorno; hoy está vacía porque no se observó ninguna variable.

**Prueba negativa** (`scripts/ci/gate-selftest.mjs`, que se ejecuta en cada CI dentro de «ESLint + TypeScript»). Alimenta al gate real con informes sintéticos y exige estos resultados:

| Caso | Veredicto exigido |
|---|---|
| Todo en orden, omisiones según el perfil | GO |
| Omisión inesperada (fuera del perfil) | NO-GO |
| Prueba no ejecutada sin anotación `skip` | NO-GO |
| Omisión prevista que deja de producirse | NO-GO |
| Prueba inventariada ausente del informe (shard perdido) | NO-GO |
| Prueba de accesibilidad omitida | NO-GO |
| Prueba fallida | NO-GO |
| Job de navegador omitido en modo completo | NO-GO |
| Job cancelado | NO-GO |
| Modo docs válido | GO |
| Modo docs con un navegador ejecutado | NO-GO |
| Modo docs sin evidencia | NO-GO |
| Modo desconocido | NO-GO |

### 11.2 Trazabilidad de la evidencia reutilizada

La evidencia (esquema 2) registra:
- el commit probado (`GITHUB_SHA`, que en un PR es el commit de fusión), su árbol y sus padres;
- la cabeza del PR, el evento, `workflow_ref` y `workflow_sha`;
- `run_id`, `run_attempt` y el id del job «Quality Gate», que se lee en la API, no lo declara el artefacto;
- las omisiones observadas, los totales y las intermitencias.

La clasificación solo la acepta si se cumplen todas estas condiciones:
1. `run_attempt` es el intento final del run, y ese intento terminó en `success`.
2. La cabeza probada y el evento coinciden con los del run. En ejecuciones manuales, el commit probado es la cabeza.
3. El job indicado existe, se llama «Quality Gate», pertenece a ese run y a ese intento, terminó en `success` y probó la misma cabeza.
4. El árbol del commit probado se reconstruye desde git:
   - si el commit sigue disponible, se usa directamente y se comprueban sus padres;
   - si no, se rehace la fusión limpia de base y cabeza (`git merge-tree`), como hace GitHub con `refs/pull/N/merge`. Lo comprobé con la fusión real del PR #39: el árbol reconstruido es idéntico.

   El árbol debe coincidir con el declarado, y su huella se recalcula. La lista de documentos de la evidencia sale de git, no del artefacto.

Las evidencias del esquema 1 (anteriores a esta revisión) se rechazan, así que el primer commit documental tras este cambio necesitará antes un CI completo con evidencia del esquema 2. Si falta un dato de trazabilidad, no se publica evidencia, pero el veredicto no cambia.

El autotest del clasificador cubre:
- reconstrucción con el commit disponible;
- padres falsos → rechazada;
- commit de fusión eliminado (`gc --prune`) → reconstruido desde base y cabeza, con la misma huella;
- un solo padre o un SHA mal formado → no verificable.
