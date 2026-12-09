# NDS-V5B-R1: refinamiento del portafolio editorial

Revisión de refinamiento sobre el PR #24 (rama `feat/nds-v5b-editorial-portfolio`). No es un rediseño: se conserva la composición editorial de NDS-V5B, sus textos, sus imágenes y el estado `noindex`.

- Base auditada: `3424efb` (NDS-V5B entregado). HEAD local y remoto coincidían antes de empezar; no había trabajo nuevo que proteger.
- Fecha: 2026-12-09.
- Alcance tocado: `src/components/portfolio/*` (CSS del hero y del carrusel, lógica de la intro), pruebas por motor y un flujo de CI propio. No se tocaron Home, encabezado, pie, APIs, Supabase, autenticación, reseñas, WhatsApp, SEO global, textos comerciales ni imágenes de proyecto.

## 1. Problemas encontrados

| # | Problema | Dónde | Severidad |
|---|---|---|---|
| P1 | En móvil la propuesta de valor quedaba muy abajo: la escena reservaba 74cqw de alto y el titular empezaba en 596 px a 390×844; el CTA terminaba en 937 px, fuera de la primera pantalla. | Hero ≤ 699 px | Alta |
| P2 | Etiquetas de las capturas ("01 Sistema web empresarial", "02 Plataforma digital") a 10 px sobre fondo translúcido: legibilidad baja sobre la captura clara de ORVENTI. | Hero móvil | Media |
| P3 | Tablet (768–1199 px) heredaba la columna única de móvil: titular a 834 px (768×1024) y 1049 px (1024×768), CTA a 1286 / 1359 px. | Hero tablet | Alta |
| P4 | "STUDIO" del índice recortado a 768 px (10cqw). | Hero tablet | Media |
| P5 | Intro cinematográfica de ~2,15 s hasta que el hero era legible; la cortina se apoyaba en un temporizador de 3 s. | Intro | Alta |
| P6 | El listener `animationend` de la cortina no se retiraba al desmontar; "omitir" podía ejecutarse cuando la intro ya no estaba en curso. | Intro | Baja |
| P7 | Vista 3D abierta en pantallas ≤ 480 px: la cubierta girada y la página se salían del marco (recorte a ambos lados). | Carrusel | Media |
| P8 | Firefox y WebKit nunca se habían ejecutado contra el portafolio. | QA | Alta (riesgo) |

## 2. Correcciones aplicadas

- **Hero móvil (P1, P2).** Orden de lectura Identidad → Proyectos → Propuesta → CTA sin reducir el titular monumental: la escena se superpone 10cqw al final de "DIGITAL" y baja a 61cqw de alto; ventana 78cqw y teléfono 29cqw. Las etiquetas pasan a 11 px, `#eef4ff`, fondo opaco y prefijo `-webkit-backdrop-filter`. Se ajustaron márgenes del titular, regla, descripción (16 px / 1,55) y acciones.
- **Hero tablet (P3, P4).** Nueva disposición en dos columnas entre 700 y 1199 px: titular, regla, descripción y CTA a la izquierda; escena a la derecha; índice en una fila de tres columnas al cierre del hero. En tablet horizontal (≥ 900 px y relación ≥ 5/4) el índice sube a la esquina superior derecha, como en escritorio. "STUDIO" pasa a 8cqw (6,4cqw en horizontal) y ya no se recorta.
  - *Decisión de composición documentada:* el tablet deja de ser una columna larga y adopta una versión intermedia de la composición de escritorio. El escritorio (≥ 1200 px) no cambia.
- **Intro (P5, P6).** Cortina de 0,45 s con retardo de 0,5 s (termina en ~0,95 s); trazo 0,42 s, relleno 0,3 s; el hero empieza a entrar a los 520 ms (antes 1 250 ms). El temporizador de seguridad baja de 3 000 a 1 400 ms. El listener `animationend` se retira en la limpieza y "omitir" solo actúa si la intro está en curso. Se mantiene: una vez por sesión (`sessionStorage`), omitible con tecla o clic, `pointer-events: none` (no bloquea navegación, foco ni scroll), desactivada con movimiento reducido, y el hero es visible sin JS (la cortina es solo CSS y termina sola).
- **Carrusel (P7).** En ≤ 480 px la vista abierta usa `translate: 28% -50%` y `scale: .54`: cubierta y página caben completas (medido: 21–354 px de 375 px; 21–299 px de 320 px). Sin autoplay y sin tarjetas planas.
- **Compatibilidad (P8).** Nueva prueba por motor (`tests/cross-browser/portfolio-engines.spec.ts`) y flujo de CI propio `Portfolio cross-browser` (Firefox y WebKit), separado de `Website QA`.

## 3. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/components/portfolio/portfolio-hero.module.css` | Tiempos de la intro, móvil, nuevas reglas de tablet y tablet horizontal, prefijos `-webkit-`. |
| `src/components/portfolio/portfolio-motion.tsx` | Temporizador 1 400 ms, retirada del listener `animationend`, guarda en "omitir", spotlight 1 500 / 700 ms. |
| `src/components/portfolio/project-carousel.module.css` | Vista abierta en ≤ 480 px. |
| `tests/cross-browser/portfolio-engines.spec.ts` | Nuevo: 7 pruebas por motor. Fuera de `tests/e2e`, así que el recuento de `Website QA` no cambia. |
| `playwright.browsers.config.ts` | Nuevo: proyectos Firefox (escritorio, móvil táctil) y WebKit (escritorio, iPhone 13, iPad horizontal). |
| `.github/workflows/portfolio-cross-browser.yml` | Nuevo flujo filtrado por rutas del portafolio. Se puede retirar sin afectar a `Website QA`. |
| `.gitignore` | Informes del flujo nuevo. |
| `docs/evidence/nds-v5b-r1/*.webp` | Capturas antes/después (276 KB en total). |

No se modificó ninguna prueba existente.

## 4. Antes y después

Posiciones medidas en Chromium con la intro ya vista (px desde el inicio del documento).

| Resolución | Titular "Ideas que…" (antes → después) | Fin del 2.º CTA (antes → después) | ¿CTA en la 1.ª pantalla? |
|---|---|---|---|
| 375×667 | 578 → 527 | 918 → 840 | No (pantalla de 667 px; queda a un gesto) |
| 390×844 | 596 → 544 | 937 → 858 | El primer CTA sí; el segundo asoma 14 px por debajo |
| 430×932 | 644 → 588 | 992 → 909 | Sí |
| 768×1024 | 834 → 582 | 1286 → 1007 | Sí |
| 1024×768 | 1049 → 602 | 1359 → 984 | No (pantalla horizontal baja; el titular sí se ve) |
| 1440×900 | 462 → 462 | 867 → 867 | Sí (sin cambios) |
| 1920×1080 | 533 → 533 | 938 → 938 | Sí (sin cambios) |

Capturas en `docs/evidence/nds-v5b-r1/`: `antes-*` y `despues-*` para 375×667, 390×844, 768×1024 y 1024×768; `despues-1440x900`; y la vista 3D abierta a 375 px antes y después.

## 5. Resultado por navegador

| Motor | Cómo se validó | Resultado |
|---|---|---|
| Chromium | Local (Chromium de Playwright 1.64) y CI `Website QA` | Validado: suite v5b + prueba por motor en escritorio y móvil (26 superadas, 6 omitidas por diseño), sin errores de consola. |
| Firefox | CI `Portfolio cross-browser`, job `engines (firefox)`: escritorio 1440 y móvil táctil 390 | Validado: 26 superadas, 6 omitidas por diseño, 0 fallos, sin reintentos. |
| WebKit | CI `Portfolio cross-browser`, job `engines (webkit)`: escritorio 1440, iPhone 13, iPad horizontal | Validado: 39 superadas, 9 omitidas por diseño, 0 fallos, sin reintentos. |

Qué cubre la prueba por motor: Manrope cargada, filtro SVG `#pf-ink-outline` presente, capturas decodificadas, `adoptedStyleSheets` en la segunda visita, intro oculta antes de 1,5 s con foco disponible durante la intro, navegación de cliente sin repetir intro, movimiento reducido sin animaciones, cambios rápidos del carrusel, foco tras el cambio, Escape, vista abierta sin recorte, desbordamiento en los siete anchos, y Home, Servicios y Contacto sin errores. La suite `v5b-portfolio` completa (axe incluido) corre también en ambos motores.

Incidencias de la validación por motor, ya resueltas:

- El primer intento en CI se agotó a los 20 minutos instalando las dependencias de sistema de WebKit (descarga de apt bloqueada). Se separó en un job por motor, con reintentos y tiempo de espera de apt.
- En WebKit, las precargas RSC de los enlaces del encabezado que siguen en curso cuando la prueba navega a otra página se reportan como error de página ("due to access control checks"). Afectaba a Home y Servicios igual que al portafolio; no es un fallo de R1. La prueba ahora espera a `networkidle` antes de salir y registra las peticiones fallidas; las aserciones no cambiaron. En la ejecución final solo se cancela el script de Vercel Analytics, que no existe en local.
- Las pruebas de `v5b-portfolio` que se limitan al proyecto `desktop-1440` (desbordamiento en 7 anchos e intro) se omiten en Firefox y WebKit por el nombre del proyecto; sus equivalentes están en la prueba por motor.

En este entorno de trabajo el proxy bloquea la descarga de Firefox y WebKit (`cdn.playwright.dev` responde 403), por eso esos motores se ejecutan solo en CI. Safari real en iOS/macOS y Firefox para Android: **NO VALIDADOS** (WebKit de Playwright es una aproximación, no Safari).

## 6. Matriz responsive

| Resolución | Composición | Desbordamiento | Observaciones |
|---|---|---|---|
| 375×667 | Columna: nombre, escena, propuesta, CTA, índice | 0 | Etiquetas legibles; "DIGITAL" pisa la barra decorativa de la ventana (recurso editorial; la barra no aporta información) |
| 390×844 | Igual | 0 | Primer CTA visible sin scroll |
| 430×932 | Igual | 0 | Ambos CTA visibles |
| 768×1024 | Dos columnas + índice en fila | 0 | "STUDIO" completo |
| 1024×768 | Dos columnas + índice arriba a la derecha | 0 | Índice libre de "DIGITAL" |
| 1440×900 | Composición editorial en capas | 0 | Sin cambios |
| 1920×1080 | Composición editorial en capas | 0 | Sin cambios |
| 320×640 (extra) | Columna | 0 | Vista 3D abierta completa |

## 7. Accesibilidad

- Un único H1 con nombre accesible "Portafolio de Nexo Digital Studio" (palabras gigantes `aria-hidden`).
- axe (WCAG 2.0/2.1 A y AA) sin infracciones en la página completa, en los cuatro proyectos de `Website QA` (375 con movimiento reducido, 390, 768 y 1440).
- Foco visible en enlaces del índice, puntos, flechas y botón 3D; tras un cambio de referencia el foco permanece en el control usado; el contador `aria-live` anuncia "Referencia 02 de 03: LlevaKí".
- Escape cierra la vista 3D y devuelve el estado `aria-pressed="false"` con el foco en el mismo botón.
- La intro tiene `pointer-events: none` y no captura el foco: se puede tabular durante la intro (comprobado por prueba).
- Movimiento reducido: sin cortina, sin animaciones en el hero (`getAnimations()` = 0), cursor personalizado desactivado.

## 8. Rendimiento

Medido en local, servidor de producción (`next start`), Chromium headless, 6 cargas por variante (2 tandas × 3), misma máquina y mismas condiciones. Móvil = 390×844 con CPU ×4. "Hero legible" = la cortina ya no cubre y el titular y el CTA principal tienen opacidad completa.

| Métrica (mediana) | V5B escritorio | R1 escritorio | V5B móvil | R1 móvil |
|---|---|---|---|---|
| LCP | 206 ms | 204 ms | 332 ms | 280 ms |
| CLS | 0 | 0 | 0 | 0 |
| Hero legible | 2 363 ms | 1 150 ms | 2 491 ms | 1 239 ms |
| JS transferido | 260 KB | 260 KB | 249 KB | 249 KB |

- La mejora principal es el tiempo hasta que el contenido es accesible visualmente: −51 % en escritorio y en móvil.
- LCP y JS no cambian de forma relevante (R1 no añade JavaScript ni dependencias).
- Limitaciones: valores de laboratorio en local, sin red real ni dispositivo real. No se ejecutó Lighthouse y no se reporta INP (requiere interacción real o datos de campo).

## 9. Pruebas

| Paso | Resultado |
|---|---|
| `npm ci` | OK (463 paquetes) |
| `npm run lint` | OK, 0 advertencias |
| `npm run typecheck` | OK |
| `npm run build` | OK (ver riesgo R1 sobre el aviso de seguridad) |
| `npm run test:e2e` local | 322 superadas, 18 omitidas, 1 fallo de entorno |
| `Website QA` en CI (commits `2087449`, `cdbe4a0`, `f9c6d51`) | Superado |
| `Portfolio cross-browser` en CI (`f9c6d51`) | Firefox y WebKit superados |
| Vercel Preview (`f9c6d51`) | Despliegue correcto |

El fallo local es `v4-1-motion-visibility › record a short real-motion browser demonstration`: graba un vídeo y necesita el ffmpeg de Playwright, que no está disponible en este entorno. En CI pasa. No se tocó.

**Las 18 pruebas omitidas** son omisiones condicionales por proyecto, intencionadas, no `fixme` ni fallos ocultos:

| Prueba | Proyectos donde se omite | Motivo | N.º |
|---|---|---|---|
| v4-motion: reveal y foco | mobile-375 | Ese proyecto corre todo con movimiento reducido | 1 |
| home-proposal: hero a 390 | tablet-768, desktop-1440 | Solo aplica a 390 px | 2 |
| v4-1: fotogramas del hero | mobile-390, tablet-768 | Evidencia solo en escritorio | 2 |
| v4-1: hover de tarjetas | mobile-390, tablet-768 | Requiere puntero fino | 2 |
| v4-1: axe con movimiento reducido | mobile-390, tablet-768 | Se ejecuta una vez en escritorio | 2 |
| v4-1: vídeo de evidencia | mobile-390, tablet-768 | Se graba una vez en escritorio | 2 |
| v5b: carrusel táctil | desktop-1440 | Solo proyectos táctiles | 1 |
| v5b: desbordamiento en 7 anchos | mobile-375, mobile-390, tablet-768 | Recorre todos los anchos desde escritorio | 3 |
| v5b: intro y movimiento reducido | mobile-375, mobile-390, tablet-768 | Comportamiento de escritorio | 3 |
| **Total** | | | **18** |

Regresiones revisadas: Home (`home-proposal`, `v4-*`), Servicios y su `ProjectShowcase` (`v6-showcase`, `interiors-v4`), Contacto (`v7-contact`), APIs de reseñas y panel de administración (`v10-reviews`, `v3-admin-*`) siguen en verde. La prueba por motor vuelve a cargar Home, Servicios y Contacto sin errores de consola.

## 10. Riesgos y pendientes

- **R1, seguridad de Next.js.** `next@16.4.3` está en el rango afectado (16.0.0–16.4.4) por avisos de severidad moderada (GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8, GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vvgp-ww4w-46vf). `npm audit` propone `next@16.5.1`, fuera del rango declarado. El build muestra un aviso de actualización y en este entorno falla de forma intermitente por ese aviso (al reintentar pasa). **No se actualizó aquí**, como pide el brief. Propuesta: un PR de seguridad independiente que suba Next.js a la versión corregida, ejecute la suite completa y valide el Preview antes de fusionar.
- **R2.** Safari real (iOS/macOS) y Firefox Android no validados; WebKit de Playwright es una aproximación.
- **R3.** A 390×844 el segundo CTA queda 14 px por debajo del pliegue; el primero es visible. Reducir más exigiría encoger el titular, que el brief descarta.
- **R4.** En la vista 3D abierta a ≤ 480 px el texto de la página interior es pequeño. Es decorativo (`aria-hidden`); la misma información está en texto real justo debajo.
- **R5.** El flujo `Portfolio cross-browser` añade unos minutos de CI solo cuando cambia el portafolio. Puede retirarse borrando el flujo y `playwright.browsers.config.ts`.
- Se mantiene `noindex` y el PR sigue en Draft.
