# NEXO-V6-P4-B — Servicios como galería cinematográfica

**Estado:** Draft, pendiente de revisión de Alex. No fusionar sin su autorización.
**Base:** `main` en `b143441` (P4-A fusionado).
**Dirección:** B, «Cinematic Service Gallery», elegida por Alex el 2026-12-11 a partir de la exploración P4-B-PRE ([canvas](https://claude.ai/artifact/Ak8L7cUcxeDFUvVLLX6Fgr)).

## 1. Qué cambia

La sección `#servicios` de la Home deja de ser una lista de filas y pasa a ser una galería por capítulos:

- **Escritorio (≥1024 px, con movimiento permitido).** La sección se queda fijada bajo la navegación. Cada capítulo ocupa el escenario completo: numeral monumental, título, descripción, enlaces a sus páginas de servicio, lo que incluye, y una escena 3D dibujada con CSS. El desplazamiento pasa de un capítulo a otro, con una transición de profundidad (el capítulo saliente se acerca y se desvanece, el entrante sube desde el fondo). Un índice inferior con 6 botones permite saltar a cualquier capítulo y muestra el progreso.
- **Móvil, tableta, movimiento reducido y sin JavaScript.** Los capítulos se apilan como bloques completos (copia y escena), todos visibles, sin fijado ni índice.

Cabecera de la sección sin cambios: «02 Servicios», «Lo que imaginas, lo construimos.» y el mismo párrafo.

## 2. Contenido: una sola fuente

Todo sale de `src/lib/content.ts` (`services`). Los 9 servicios se agrupan en 6 capítulos, igual que en la exploración:

| Capítulo | Etiqueta | Servicios (slug) |
| --- | --- | --- |
| 01 Desarrollo web | Web | sitios-corporativos, landing-pages |
| 02 Software empresarial | Software | sistemas-web |
| 03 Aplicaciones móviles | Apps | aplicaciones-moviles |
| 04 Automatización | Flujos | automatizacion |
| 05 Inteligencia artificial | IA | inteligencia-artificial |
| 06 Complementos | APIs · QA · SEO | integraciones, auditoria-qa, seo |

Descripción = `short` del primer servicio del capítulo. «Incluye» = viñetas del servicio (o la primera de cada uno en capítulos múltiples). Si falta un slug, la compilación falla. Los 9 enlaces `/servicios/{slug}` se mantienen, una vez cada uno.

## 3. Archivos

- `src/components/v6/service-gallery.tsx` (nuevo, cliente): galería, escenas CSS, índice y script de arranque.
- `src/components/v6/service-gallery.module.css` (nuevo).
- `src/components/v6/v6-sections.tsx`: `serviceChapters` y nuevo `V6Services`.
- `src/components/v6/v6.module.css`: `.servicesHead`.
- `tests/e2e/nexo-v6-p4-b-services.spec.ts` (nuevo), registrado en `playwright.config.ts` (incluido mobile-375 con movimiento reducido) y `playwright.browsers.config.ts`.
- `tests/e2e/home-refinement.spec.ts`: el selector de «fila» pasa de `#servicios li` a `#servicios [data-sg-chapter]` (ahora cada capítulo contiene su propia lista de enlaces). La comprobación es la misma: sin revelado pendiente y sin animaciones antes del clic.
- `.github/workflows/portfolio-cross-browser.yml`: rutas de la spec nueva y de `src/lib/content.ts`.

Sin dependencias nuevas.

## 4. Decisiones técnicas

- **Modo decidido antes del primer pintado.** Un script en línea pone `data-mode="pin"` si se cumple `(min-width:1024px) and (prefers-reduced-motion: no-preference)`. Así no hay salto de diseño (CLS 0) y sin JavaScript queda apilado.
- **Fijado con `position: sticky`**, sin librerías. La altura del recorrido es `100svh − nav + 5 × 60svh`. El capítulo activo se calcula con un solo listener de scroll pasivo y `requestAnimationFrame`; `ResizeObserver` recalcula la geometría.
- **Sin animaciones infinitas.** La profundidad de la escena va ligada al desplazamiento (`--sg-progress`). Una animación infinita impedía que las esperas de las pruebas (y el montaje diferido de la escena 3D del asistente) terminaran.
- **Teclado.** Al enfocar un enlace de un capítulo oculto, la galería salta a ese capítulo, así el foco nunca queda invisible. Los capítulos inactivos tienen `pointer-events: none`.
- **Índice accesible.** Son botones (no enlaces, para no alterar el recuento de 9 enlaces de servicio), de 44 px de alto, con `aria-current="step"`. El nombre accesible contiene el texto visible («Ir al capítulo 05 IA: Inteligencia artificial»), como pide WCAG 2.5.3.
- **Ratón viajero K0–K4 intacto.** La escena vive dentro del carril (`data-v6-lane`, ≤78 % del ancho), y el ratón sigue en el margen derecho. La sección es más alta, así que el tramo K2→K3 se alarga, sin cambios en `v6-motion.tsx`.
- **NEXO Assistant sin cambios.** El robot no se solapa con el índice ni con los enlaces (la prueba de colisiones del asistente pasa).

## 5. Comprobaciones locales (Chromium)

- Specs de la Home afectadas: home-proposal, home-refinement, nexo-v6-home, nexo-v6-p3-commercial, nexo-assistant: **196 pasan**, 6 omitidas por diseño.
- Spec nueva: **29 pasan**, 3 omitidas (prueba del carril solo en escritorio).
- Axe WCAG 2.1 AA: la Home completa y `#servicios` sin incidencias.
- Sin JavaScript: modo apilado, 9 enlaces, todos los capítulos visibles.
- Movimiento reducido: modo apilado.
- Desbordamiento horizontal: 0 px a 360 y 1440 px.
- `tsc` y `eslint` limpios; `npm run build` correcto.

Firefox, WebKit y las 20 repeticiones del Digital Lab en WebKit móvil se validan en el CI («Portfolio cross-browser»), porque esos navegadores no se pueden descargar en esta sesión.

## 6. Rendimiento (build de producción local, red sin limitar)

| | Escritorio antes | Escritorio después | Móvil antes | Móvil después |
| --- | --- | --- | --- | --- |
| LCP (3 cargas, ms) | 344 / 212 / 200 | 244 / 224 / 232 | 372 / 572 / 404 | 416 / 428 / 564 |
| CLS | 0 | 0 | 0 | 0 |
| JS inicial | 274,4 KB | 276,0 KB | 266,0 KB | 268,3 KB |
| Tarea larga máx. | 1053 ms | 1009 ms | 1115 ms | 1071 ms |

La tarea larga máxima es la escena 3D del asistente, igual que antes. El coste de la galería es de unos 2 KB de JS.

Datos completos: `docs/evidence/nexo-v6-p4-b/rendimiento-*.json`.

## 7. Evidencias

`docs/evidence/nexo-v6-p4-b/`:
- `antes-servicios-1440.webp`, `antes-servicios-390.webp`
- `p4b-1440-entrada.webp`, `p4b-1440-cap1…6.webp`
- `p4b-390-seccion.webp`

## 8. Fuera de alcance

No se tocan: el Hero, el ratón viajero K0–K4, el Digital Lab, Proyectos destacados (Glass Folder Cards), el Portafolio, NEXO Assistant, Soluciones por sector ni el Proceso de trabajo. P4-C y P4-D no se han empezado.
