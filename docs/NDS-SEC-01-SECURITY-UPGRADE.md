# NDS-SEC-01: actualización de seguridad de Next.js

Intervención de seguridad sobre las dependencias, sin rediseño ni refactorización. Rama `fix/nds-sec-01-nextjs`, creada desde `main` en `2765b28` (PR #24 fusionado; árbol de trabajo limpio y sin commits nuevos en `main`).

Fecha: 2026-12-09.

## 1. Versiones iniciales y finales

| Paquete | Tipo | Antes | Después |
|---|---|---|---|
| `next` | producción | 16.4.3 | **16.4.6** |
| `eslint-config-next` | desarrollo | 16.4.3 | **16.4.6** |
| `@next/env`, `@next/swc-*`, `@next/eslint-plugin-next` | transitivas de las anteriores | 16.4.3 | 16.4.6 |
| `react` / `react-dom` | producción | 19.2.0 | 19.2.0 (sin cambios) |

`npm ls next eslint-config-next react react-dom`: una sola copia de cada paquete; `@vercel/analytics` usa la misma `next@16.4.6` (deduplicada). El rango de pares de `next@16.4.6` admite `react ^19.0.0`.

## 2. Vulnerabilidades identificadas

Línea base (`npm audit`, `main` en `2765b28`):

| Ámbito | Críticas | Altas | Moderadas | Total |
|---|---|---|---|---|
| Todo (`npm audit`) | 1 | 0 | 8 | 9 |
| Producción (`--omit=dev`) | 0 | 0 | 1 (`next`, 7 avisos) | 1 |

Desarrollo (no viajan al sitio publicado): `cross-spawn` 7.0.6 (crítica, solo Windows), `minimatch` (moderada) y la familia `typescript-eslint` 8.72.0 (moderada, a través de `minimatch`). Todas llegan por `eslint` y `eslint-config-next`.

## 3. Identificadores y avisos oficiales

Fuente: [Next.js November 2026 Security Release](https://nextjs.org/blog/november-2026-security-release) (3 nov 2026; corrección en 16.4.5 para la rama 16.4) y GitHub Advisories. Severidad según npm audit; el blog clasifica GHSA-mfr8 como alta.

| Aviso | Tema | Rango afectado | Condición para que aplique | ¿Aplica a Nexo? |
|---|---|---|---|---|
| [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h) | Divulgación entre root params con `use cache` + `unstable_cache` | 16.3.0–16.4.4 | Cache Components activado | No: `next.config.ts` no activa Cache Components y no hay `use cache` ni `unstable_cache` en `src/` |
| [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) | Fuga entre root params en `use cache` anidados | 16.2.0–16.4.4 | Cache Components | No |
| [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) | Colisión de caché con argumentos binarios en `use cache` | 16.0.0–16.4.4 | `use cache` | No |
| [GHSA-vvgp-ww4w-46vf](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) | Envenenamiento del shell compartido | 16.4.0–16.4.4 | Autoalojado con `next start` y Cache Components | No (Vercel, sin Cache Components) |
| [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) | Inyección de respuestas entre clientes | 16.0.0–16.4.4 | Autoalojado detrás de proxy HTTP/1.1 que devuelve un `Response` obtenido sin cambios | No: despliegue en Vercel; las rutas API no reenvían respuestas obtenidas |
| [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) | Cookie expuesta en cabecera interna en rutas Edge | 16.0.0–16.4.4 | Route handlers / API Edge que usan `NextResponse.cookies.set()` + JS atacante en el mismo origen | Poco probable: las rutas API son `runtime = "nodejs"`. El middleware (Edge) sí fija cookies de sesión de Supabase en `/admin`; no se pudo descartar del todo sin Supabase configurado, por eso se corrige igualmente |
| [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) | Evasión del bloqueo de SVG en Image Optimization | 16.0.0–16.4.4 | Imagen controlada por el atacante desde un origen permitido | Bajo: no hay `remotePatterns`; `next/image` solo sirve imágenes propias del repositorio |

Conclusión: según el código revisado, ninguno de los siete avisos se puede explotar de forma clara en esta aplicación, y GHSA-f3mh queda como el único de exposición incierta. Aun así, todos se corrigen con la actualización.

## 4. Cambios realizados

- `npm install --save-exact next@16.4.6` y `npm install --save-dev --save-exact eslint-config-next@16.4.6`.
- `package-lock.json` regenerado por npm: solo cambian versiones e integridades de `next`, `eslint-config-next` y sus paquetes `@next/*` (50 líneas añadidas y 50 eliminadas). No se editó a mano ni se usó `npm audit fix --force`.
- Ningún cambio de código, configuración, pruebas, textos, imágenes, autenticación ni variables.
- Este informe.

## 5. Justificación de la versión elegida

- **16.4.6** es el último parche de la rama 16.4 (9 nov 2026) e incluye la corrección de 16.4.5. Mantiene el mismo menor que ya estaba en producción, así que el riesgo de compatibilidad es mínimo. El build, las rutas y las pruebas resultan idénticos.
- **16.5.1** no hace falta: tras subir a 16.4.6, `npm audit --omit=dev` reporta 0 vulnerabilidades. Cambiar de menor (16.5) añadiría riesgo sin aportar seguridad; queda para una actualización funcional planificada.
- No se usaron versiones canary, rc ni preview.

## 6. Auditoría antes y después

| Ámbito | Antes | Después |
|---|---|---|
| Producción (`npm audit --omit=dev --json`) | 1 moderada (`next`, 7 avisos), salida 1 | **0**, salida 0 |
| Todo (`npm audit --json`) | 1 crítica + 8 moderadas, salida 1 | 1 crítica + 7 moderadas, salida 1 |

Las 8 que quedan son las de desarrollo descritas en la sección 2: no son nuevas ni las introduce este cambio. Una simulación con `npm audit fix --package-lock-only` (sin `--force`, hecha en una copia aparte y no aplicada) las corrige todas subiendo solo el lockfile: `cross-spawn` 7.0.6 → 7.1.2 y `typescript-eslint` 8.72.0 → 8.75.0. Queda propuesto como PR separado (ver sección 11).

## 7. Lint, TypeScript y build

| Comando | Salida |
|---|---|
| `npm ci --no-audit --no-fund` | 0 |
| `npm ls next eslint-config-next react react-dom` | 0 |
| `npm run lint` | 0 (0 advertencias) |
| `npm run typecheck` | 0 |
| `npm run build` | 0 al primer intento (`▲ Next.js 16.4.6 (webpack)`) |

- Desaparece el aviso de seguridad de Next.js. Con 16.4.3 hacía fallar el build en uno de cada dos intentos en el entorno de trabajo.
- La tabla de rutas del build es idéntica a la de `main`: mismas rutas estáticas, SSG y dinámicas, y el middleware.
- Se mantiene un aviso que ya existía: la convención `middleware` está obsoleta en Next 16 y se recomienda `proxy`. No se cambió porque queda fuera de alcance y afecta a la protección del panel; se recomienda migrarlo en un PR propio.

## 8. Pruebas automatizadas y de accesibilidad

| Ejecución | Resultado |
|---|---|
| `npm run test:e2e` local (Chromium) | 322 superadas, 18 omitidas, 1 fallo de entorno. Igual que `main` |
| Prueba por motor del portafolio (Chromium, escritorio y móvil) | 26 superadas, 6 omitidas por diseño |
| `Website QA` (CI, Next 16.4.6) | **323 superadas, 18 omitidas, 0 fallos**: igual que la referencia de `main` |
| `Portfolio cross-browser` (CI, lanzado con `workflow_dispatch`) | Firefox: 26 superadas, 6 omitidas, 0 fallos. WebKit: 39 superadas, 9 omitidas, 0 fallos. Mismos resultados que con 16.4.3 |

- **Fallo de entorno:** es `v4-1 › record a short real-motion browser demonstration`, que necesita el ffmpeg de Playwright. Falla igual en `main` dentro de este entorno y pasa en CI.
- **Las 18 omitidas** son condicionales por proyecto y ya estaban documentadas en `docs/NDS-V5B-R1-REFINAMIENTO.md` §9.
- **Accesibilidad:** axe con WCAG 2.1 AA pasa sin infracciones en Home, interiores y portafolio, en los cuatro proyectos.
- No se modificó ni se omitió ninguna prueba.

## 9. Regresiones comprobadas

Cubiertas por la suite e2e (sin cambios respecto a `main`) y por una prueba de humo sobre `next start` con 16.4.6:

| Área | Evidencia |
|---|---|
| Home y hero cinematográfico | `home-proposal`, `home-refinement`, `v4-motion-experience`, `v4-1-motion-visibility` |
| Portafolio NDS-V5B-R1, intro y carrusel 3D | `v5b-portfolio` y prueba por motor: intro < 1,5 s, sesión, movimiento reducido, cambios rápidos, Escape y vista abierta sin recorte |
| Servicios y Soluciones | `v6-showcase`, `interiors-v4`; ambas responden 200 |
| Contacto y WhatsApp | `v7-contact` |
| Menú móvil | `mobile-375`, `site` |
| SEO, canonical, sitemap y robots | `seo`; `/robots.txt` y `/sitemap.xml` responden 200; portafolio con `noindex, follow` |
| Reseñas | `v10-reviews`. Sin Supabase local, `POST /api/reviews` responde 503 (degradación controlada, igual que antes) |
| Panel y autenticación | `v3-admin-*`. `/admin/resenas` redirige a login (307), `GET /api/admin/reviews` responde 401 y `/admin/login` mantiene `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store` |
| Middleware | Mismo `matcher` y mismas cabeceras de seguridad |
| Hidratación | La prueba por motor no detecta errores de consola ni de página en Home, Servicios, Contacto y portafolio |
| Responsive | Desbordamiento horizontal 0 en 375, 390, 430, 768, 1024, 1440 y 1920 |

No hay cambios visuales que comparar: no se tocó CSS, componentes ni recursos, y las pruebas visuales y de posición del PR #24 pasan sin cambios.

## 10. Estado del Preview de Vercel

- Build de Vercel: correcto (estado `success` en el commit del PR y comentario de Vercel en «Ready»).
- Preview de la rama: `https://nexo-digital-git-fix-nds-2e1be2-derlyzambrano70-9752s-projects.vercel.app`.
- Desde el entorno de trabajo no se puede abrir el Preview (la red lo bloquea). La comprobación funcional de rutas se hizo con el mismo build de producción en local (sección 9) y en CI; conviene una revisión manual rápida del Preview.
- Un Preview correcto confirma que el build y las rutas funcionan en Vercel; no sustituye esta auditoría.

## 11. Riesgos residuales

- **Desarrollo (no bloqueante para producción):**
  - `cross-spawn` <7.1.1 (GHSA-ghv9-86vm-4v8m crítica; GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f altas): inyección de comandos solo en Windows al lanzar procesos. Aquí solo lo usa ESLint en máquinas de desarrollo y en CI (Ubuntu).
  - `minimatch` (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4, moderadas): denegación de servicio y escape incorrecto de patrones, a través de `typescript-eslint`.
  - **Propuesta NDS-SEC-02:** aplicar `npm audit fix` sin `--force` (solo lockfile) en un PR aparte.
- **`middleware` → `proxy`:** la convención está obsoleta. Funciona en 16.4.x, pero conviene migrarla antes de Next 17 en un PR propio, con pruebas del panel.
- **GHSA-f3mh:** su exposición en el middleware de `/admin` no se pudo verificar sin Supabase configurado. Queda corregido por la actualización.
- **Validación parcial:** Safari real y Firefox Android no se validaron; WebKit y Firefox de Playwright en CI son aproximaciones.

## 12. Dictamen final

**GO condicionado.** Las vulnerabilidades objetivo de Next.js quedan corregidas y producción sale con 0 en `npm audit`. Siguen documentadas vulnerabilidades de desarrollo que ya existían (1 crítica solo en Windows y 7 moderadas), con una corrección no forzada propuesta en un PR aparte (NDS-SEC-02). Website QA, Firefox, WebKit y Vercel están en verde, y no se observan regresiones funcionales ni de seguridad.
