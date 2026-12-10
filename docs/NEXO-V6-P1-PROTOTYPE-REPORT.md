# NEXO-V6-P1 · Prototipo «Beyond the Click» en `/v6`

**Rama:** `feat/nds-v6-beyond-the-click` (desde `main` 9812a73) · **Ruta:** `/v6` (aislada, `noindex, nofollow`) · **Fecha:** 2026-12-09

> **Actualización R1 (2026-12-10):** el ratón provisional se sustituyó por el recurso premium del propietario. Ver `docs/NEXO-V6-P1-R1-REPORT.md`.

Primer prototipo funcional de NEXO V6, fiel al prompt original «A maker's landing page built on one travelling product». La Home de producción no cambia. Las mediciones de este informe se tomaron en local sobre `next build` + `next start` con Playwright Chromium; Firefox y WebKit se validan en el flujo de CI «Portfolio cross-browser», ampliado a `/v6`.

---

## 1. Arquitectura

```
src/app/v6/page.tsx                 Ruta (Server Component, dinámica como la Home)
 ├─ metadata: robots noindex/nofollow, sin canonical · viewport themeColor #EFE9DD
 ├─ next/font: Newsreader 500 (romana) + Newsreader 400 itálica + Courier Prime 400/700, solo en /v6
 ├─ preload del mouse solo en escritorio y sin movimiento reducido
 └─ <div data-v6-root> (CSS Module encapsulado)
     ├─ V6Nav         nav fija 58 px, translúcida, blur 12 px; <details> como menú móvil (funciona sin JS)
     ├─ V6Hero        01 · H1, propuesta, CTA, franja verificable, escenario del mouse, wordmark NEXO
     ├─ V6Services    02 · dos columnas + filas hairline con enlaces reales a /servicios/<slug>
     ├─ V6Lab         03 · <DigitalLab/> (cliente): un único <path>, 3 variantes, 3 datos sincronizados
     ├─ V6Material    04 · ORVENTI, LlevaKí, estudio conceptual + soluciones por sector → /soluciones
     ├─ V6Process     05 · 5 etapas reales + «Medidas de esta página» con cifras tabulares
     ├─ V6Questions   FAQ (<details>) + reseñas publicadas (lectura, sin cambios de lógica)
     ├─ V6Close       06 · frase azul, CTA, franja de pie editorial, wordmark recortado por el borde
     └─ <V6Motion/>   (cliente) mouse K0–K4, apertura del wordmark, revelados únicos, menú
```

**Decisiones clave**

- **Aislamiento.** Todo el estilo vive en `src/components/v6/v6.module.css`. Cada selector depende de `.root`; los únicos selectores sobre `html`/`body` usan `:has(.root)`, así que solo actúan mientras `/v6` está montada (fondo papel, `color-scheme: light`). No se tocaron los tokens globales.
- **Cabecera y pie.** `ProposalHeader` y `ProposalFooter` devuelven `null` en `/v6`, con el mismo patrón que ya usan para `/admin`: 2 líneas en cada archivo, sin ocultaciones globales por CSS. `/v6` aporta su propia nav y su propia franja de pie, así que no hay navegación duplicada. Una prueba verifica que Home, portafolio, servicios y admin conservan su cabecera y su pie, también tras una navegación cliente desde `/v6`.
- **MotionEnhancer global.** Todas las secciones de `/v6` llevan `data-motion="off"`. Esta ruta usa sus propios revelados.
- **Datos compartidos.** Las preguntas frecuentes se movieron de `interactions.tsx` a `src/lib/faq.ts`, sin cambio de lógica, para leerlas desde un Server Component. La Home sigue mostrando las mismas cinco preguntas en su acordeón. Servicios, sectores, etapas y proyectos se importan tal cual de `@/lib/content` y `portfolio/projects.ts`, en solo lectura.
- **Reseñas.** `/v6` llama a `loadPublishedReviews()` en solo lectura. Muestra reseñas publicadas y consentidas como filas («Valoración n/5», sin estrellas rellenas). Si no hay ninguna, muestra el mismo mensaje vacío que la Home. «Dejar una reseña» enlaza al formulario existente en `/#resenas`. No hay cambios en moderación, API, auth ni Supabase.

**Motor de movimiento (`v6-motion.tsx`)**

- **Paradas.** Las paradas K0–K4 se calculan desde el layout real:
  - **K0:** centro del escenario del hero.
  - **K1:** 55 % del hero, ya en el canal derecho.
  - **K2:** servicios.
  - **K3:** entrada del Lab.
  - **K4:** opacidad 0 antes de Material.
- **Canal derecho.** En escritorio (≥ 1024 px) las secciones dejan libre un canal derecho del 22 % (`--gutter`), que es por donde viaja el mouse.
- **Debajo de 1024 px.** El mouse queda anclado a su escenario reservado del hero: se desplaza poco, gira y se desvanece antes de llegar a la nav.
- **Cálculo por frame.**
  - Un solo `requestAnimationFrame` por scroll.
  - Interpolación `easeInOutCubic`.
  - Se aplica solo `transform` (`translate3d`, `rotate`, `scale` ≤ 1) y `opacity`, más `visibility: hidden` en 0.
  - Un límite impide que el recuadro girado suba bajo la nav.
  - El estado depende solo de `scrollY`, así que el recorrido es reversible por construcción.
- **Recalcular.** Se recalcula con `ResizeObserver` (raíz, hero, escenario y carriles), en `resize` y tras `document.fonts.ready`.
- **Sin mouse.** No hay mouse sin JS (no se renderiza) ni con `prefers-reduced-motion` (`useSyncExternalStore` sobre la media query, más `display: none` por CSS).
- **Wordmark.** El scroll del hero fija `--v6-spread`: las letras se abren desde el centro (N −6vw, E −2vw, X +2vw, O +6vw) y se hunden 0,32 em. El revelado inicial es una animación CSS sobre `translate`, que no choca con el `transform` del scroll. Hay una segunda aparición en el cierre, sin animación.

## 2. Archivos

| Archivo | Tipo | Nota |
| --- | --- | --- |
| `src/app/v6/page.tsx` | nuevo | Ruta, metadata, viewport, fuentes, preload |
| `src/components/v6/v6-sections.tsx` | nuevo | Nav, hero, secciones 02–06, FAQ/reseñas, wordmark (servidor) |
| `src/components/v6/digital-lab.tsx` | nuevo | Laboratorio (cliente) |
| `src/components/v6/lab-variants.ts` | nuevo | Fuente única: trazo, grosor, nombre y 3 datos por variante |
| `src/components/v6/v6-motion.tsx` | nuevo | Mouse, wordmark, revelados, cierre del menú |
| `src/components/v6/v6.module.css` | nuevo | Estilos encapsulados de la ruta |
| `public/images/v6/nexo-mouse-provisional.webp` | nuevo | Mouse provisional, 440×686, 28,9 KB |
| `docs/assets/v6/nexo-mouse-provisional.source.svg` | nuevo | Fuente vectorial original del mouse |
| `src/lib/faq.ts` | nuevo | Preguntas frecuentes compartidas (antes eran una constante local) |
| `src/components/proposal/interactions.tsx` | modificado | Importa las preguntas desde `faq.ts` (sin cambio de lógica) |
| `src/components/proposal/header.tsx` | modificado | `return null` en `/v6` (+2 líneas) |
| `src/components/proposal/footer.tsx` | modificado | `return null` en `/v6` (+2 líneas) |
| `tests/e2e/nexo-v6-prototype.spec.ts` | nuevo | 11 casos para `/v6` |
| `playwright.config.ts` | modificado | Añade el spec al proyecto `mobile-375` (sin quitar nada) |
| `playwright.browsers.config.ts` | modificado | Añade el spec a Firefox/WebKit (conserva el portafolio) |
| `.github/workflows/portfolio-cross-browser.yml` | modificado | Rutas de `/v6` en el filtro `paths` |
| `docs/evidence/nexo-v6-p1/*` | nuevo | Capturas WebP y `mouse-path.json` |

No se modificaron estos archivos:
- `src/app/page.tsx`
- Los componentes del portafolio V5B-R1
- APIs, middleware, auth, Supabase, tokens globales, `sitemap.ts` y `robots.ts`
- Dependencias: no hay ninguna nueva ni actualizada; no se usan Three.js, GSAP ni librerías de animación.

**Asset del mouse (D4, provisional).** Es un dibujo vectorial original hecho para este prototipo: cuerpo de tinta mate, rueda con anillo azul y sombra de contacto horneada (es la única sombra de la página). Se rasterizó con Chromium y se convirtió a WebP. No procede de ninguna marca ni fotografía. Queda documentado como **provisional** hasta tener una fotografía o un render de producto autorizado (ver §12).

## 3. Capturas en los 7 tamaños

Carpeta `docs/evidence/nexo-v6-p1/`. Primer viewport tras la carga; las capturas de 1920 px se reducen a 1440 px de ancho.

| Tamaño | Archivo | Mouse en K0 (centro x, y · ancho del recuadro) |
| --- | --- | --- |
| 375×667 | `hero-375x667.webp` | 269, 609 · 116 px (escenario móvil) |
| 390×844 | `hero-390x844.webp` | 269, 643 · 147 px |
| 430×932 | `hero-430x932.webp` | 308, 620 · 147 px |
| 768×1024 | `hero-768x1024.webp` | 598, 580 · 217 px |
| 1024×768 | `hero-1024x768.webp` | 745, 353 · 344 px (recorrido de escritorio) |
| 1440×900 | `hero-1440x900.webp` | 1048, 378 · 368 px |
| 1920×1080 | `hero-1920x1080.webp` | 1408, 435 · 431 px |

## 4. Las 3 variantes del Laboratorio

| Variante | Captura | Trazo | Datos (sobre este sitio) |
| --- | --- | --- | --- |
| Web | `lab-web.webp` · `lab-web-drawing-0.9s.webp` (a mitad del dibujo) | wireframe de página · 1,25 | 7 anchos de 375 a 1920 px · axe frente a WCAG 2.1 AA · Chromium, Firefox y WebKit |
| Software | `lab-software.webp` | panel administrativo · 1,75 | el admin exige inicio de sesión · las reseñas se publican tras moderación · RLS en la base de datos |
| Automatización | `lab-automatizacion.webp` | entrada → proceso → acción · 2,5 | el formulario de contacto ordena la solicitud · validación de reseñas en el servidor · WhatsApp se abre y la persona decide enviarlo |

**D7.** Cada dato se comprobó en el repositorio antes de usarlo:
- **Pruebas y navegadores:** `tests/e2e/*` (axe con `wcag21aa`) y el flujo cross-browser.
- **Acceso al admin:** `middleware.ts`.
- **Seguridad por fila:** `docs/database/nexo-reviews-schema.sql` (`enable row level security`).
- **Validación de reseñas:** `src/app/api/reviews/route.ts`.
- **WhatsApp:** `contact-form.tsx`.

No se presenta ningún dato como resultado de un cliente.

## 5. Desplazamiento del mouse (1440×900)

Valores de `docs/evidence/nexo-v6-p1/mouse-path.json`, medidos en el centro del recuadro:

| scrollY | 0 | 100 | 200 | 300 | 400 | 500 | 700 | 1000 | 1400 | 1800 | 2200 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| x | 1048 | 1056 | 1110 | 1225 | 1275 | 1282 | 1282 | 1282 | 1282 | 1282 | 1282 |
| y | 378 | 308 | 282 | 291 | 349 | 360 | 384 | 468 | 441 | 396 | 270 |
| opacidad | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | **0** (oculto) |
| parada | K0 | K0 | K0 | K1 | K1 | K1 | K1 | K2 | K2 | K3 | K4 |

- **Desplazamiento.** En los primeros 700 px de scroll el mouse recorre **234 px en horizontal**, frente a un mínimo de 100 px.
- **Opacidad.** Llega a 0 antes de la sección Material.
- **Capturas.** `mouse-1440-scroll-0/350/700/1400.webp`.
- **Móvil 390.** El recorrido corto mueve el mouse +22 px en x, gira de −12° a +6°, lo escala ×0,86 y lo oculta a 450 px de scroll, antes de que el escenario alcance la nav.

## 6. Prueba de reversibilidad

- **Medición.** `mouse-path.json → reversibility`: tras ir al final (`scrollY 6511`, K4, `visibility: hidden`) y volver a 0, el `transform` es **idéntico carácter por carácter**: `translate3d(911.7px, 165.2px, 0px) rotate(-14deg) scale(1)`, con opacidad 1. Captura: `reversibility-back-at-0.webp`.
- **Prueba automática.** El test «mouse viajero» repite la comprobación en 0 y en un punto intermedio (420 → 1600 → 420).
- **Cambio de layout.** El mismo test verifica que la posición se recalcula al cambiar el viewport.

## 7. Comparación con la Home actual

Capturas: `compare-home-1440.webp` y `compare-v6-1440.webp`.

| | Home (`/`) | `/v6` |
| --- | --- | --- |
| Tema | Oscuro (#081221), Manrope / DM Sans | Papel cálido #EFE9DD, Newsreader / Courier Prime |
| H1 | «Construye lo que sigue.» | «Todo comienza con *un clic.*» |
| Geometría | Radios 12–16 px, tarjetas, bento | Radio 0, filas hairline, sin tarjetas |
| Movimiento | Revelado por secciones (MotionEnhancer) | Producto viajero ligado al scroll, wordmark, Lab que se dibuja |
| LCP local, desktop | 236–376 ms (IMG) | 148–220 ms (IMG del mouse) |
| LCP local, móvil 390 con CPU ×4 | 216–292 ms (IMG) | 180–224 ms (párrafo del hero) |
| LCP con red lenta (1,6 Mbps, 150 ms), desktop | 2708–2724 ms | **2400–2404 ms** |
| LCP con red lenta, móvil con CPU ×4 | 2768–2796 ms | **1204–1324 ms** |
| CLS | 0–0,0003 | 0 local; ≤ 0,0043 con red lenta |
| JS total descargado (gzip) | 263 KB | 240 KB (la Home carga Radix y las previsualizaciones) |
| Fuentes | 61 KB | 129 KB (61 KB globales del layout + 69 KB nuevas) |

## 8. Pruebas

**Nuevas** (`tests/e2e/nexo-v6-prototype.spec.ts`, 11 casos):
- Aislamiento: noindex/nofollow, sitemap, sin enlaces públicos, cabecera y pie propios.
- Estructura y enlaces internos reales: cada `href` interno responde con menos de 400.
- Laboratorio: aria-pressed, Enter y Space, `aria-live`, un único path, dibujo de 2 s, cancelación.
- Mouse: más de 100 px en 700 px, K0–K4, reversibilidad, recálculo.
- Responsive en los 7 tamaños:
  - Sin desbordes.
  - H1 y CTA en el primer viewport, con CTA de al menos 44 px.
  - Recorte del wordmark.
  - **Zonas de exclusión** muestreadas cada 50 px de scroll: nav, H1, CTA, todos los h2, franja, selector y panel del Lab.
- Movimiento reducido.
- Sin JavaScript.
- Teclado y menú móvil (Escape devuelve el foco).
- axe WCAG 2.1 AA, en las 3 variantes.
- Integridad de Home, portafolio, servicios y admin.
- Navegación cliente desde `/v6`.

**Resultados locales (Chromium, build de producción)**

| Comando | Resultado |
| --- | --- |
| `npm ci` | OK |
| `npm run lint` (`--max-warnings=0`) | OK |
| `npm run typecheck` | OK |
| `npm run build` | OK (`ƒ /v6`) |
| Spec nuevo en los 4 proyectos | **40 pasan**, 4 omitidos a propósito: el recorrido de 7 tamaños corre una sola vez por motor, y en `mobile-375` (movimiento reducido) no hay mouse |
| Suite e2e completa | **361 pasan**, 22 omitidas, 2 fallos ajenos a este cambio (ver abajo) |

Los dos fallos están en `v4-1-motion-visibility` (Home):
- **«record a short real-motion browser demonstration».** Necesita ffmpeg y en este entorno falla con ENOENT. En CI pasa, igual que antes de este cambio.
- **«scroll reveal records before, during, and after one real transition».** Es una prueba de tiempos: espera que la sección siga a 30 px o más de su posición final en un instante concreto. Con `--repeat-each 3` falla de forma intermitente **también en `main` (9812a73)**: 2 de 9 ejecuciones, con valores de 28 y 29 px. No es una regresión de `/v6`; la referencia es CI.

**Firefox y WebKit.** No se pueden descargar en esta sesión, por el proxy. El spec se añadió a `playwright.browsers.config.ts` y el filtro `paths` del flujo «Portfolio cross-browser» incluye ahora `src/app/v6/**`, `src/components/v6/**` y el spec, de modo que el PR lo dispara. La cobertura del portafolio no cambia. El resultado se informa en el PR.

## 9. Accesibilidad

- **axe.**
  - Ejecutado con las etiquetas WCAG 2.0/2.1 A y AA sobre `[data-v6-root]`, con todo revelado: 0 violaciones.
  - También en las variantes Software y Automatización.
  - Pasa en los 4 proyectos Chromium: 375 con movimiento reducido, 390, 768 y 1440.
- **Contraste sobre #EFE9DD (D3).**

  | Color | Contraste | Uso |
  | --- | --- | --- |
  | Tinta #141C2B | 14,1:1 | Texto principal |
  | Tinta secundaria #4A5364 | 6,4:1 | Texto secundario |
  | Azul #2C4A8F | 7,0:1 | Énfasis y líneas |

  - El gris original (#767E8C, 3,38:1) **no se usa en texto**.
  - Las etiquetas Courier van a 12 px y los párrafos a 15–16 px.
- **Estructura.**
  - Un solo H1 y h2 por sección.
  - Wordmark con `role="img"` y nombre «Nexo», con las letras ocultas a lectores.
  - El SVG del Lab tiene un `<title>` que cambia con la variante.
  - Los enlaces externos anuncian «abre WhatsApp en una pestaña nueva».
- **Teclado.**
  - Botones nativos con `aria-pressed`.
  - Foco visible de 2 px en azul.
  - Menú móvil con `<details>`: Enter lo abre, Escape lo cierra y devuelve el foco, y se cierra al navegar.
  - El enlace global «Saltar al contenido» sigue presente.
- **Movimiento reducido.**
  - Sin mouse.
  - Sin apertura del wordmark.
  - Sin revelados.
  - El Lab se dibuja completo al instante.
- **Sin JavaScript.**
  - Todo el contenido es legible.
  - El Lab muestra la variante Web dibujada y los datos de las tres variantes; los botones se ocultan porque no funcionarían.
  - El FAQ y el menú funcionan con `<details>`.
  - El escenario móvil vacío se libera con un `<noscript>`.

## 10. Rendimiento

| Presupuesto | Valor medido | Estado |
| --- | --- | --- |
| LCP ≤ 2,5 s (laboratorio) | 148–220 ms local en desktop · 2,40 s en desktop con red de 1,6 Mbps y 150 ms · 1,20–1,32 s en móvil con CPU ×4 y la misma red | ✅ |
| CLS ≤ 0,05 | 0 en local · máximo 0,0043 con red lenta (cambio de fuente) · 0 durante el scroll completo | ✅ |
| JS nuevo ≤ 8 KB gzip | **5,5 KB** (chunk `app/v6/page`; el resto se comparte con el sitio) | ✅ |
| Fuentes nuevas ≤ 120 KB | **69,3 KB** (dos cortes de Newsreader: 23,2 y 23,8 KB · Courier Prime 400 y 700: 10,9 y 11,3 KB) | ✅ |
| Imagen del mouse ≤ 60 KB | **28,9 KB** (WebP 440×686 con alfa) | ✅ |
| Sin tareas > 50 ms del controlador | 0 tareas largas durante el scroll completo en desktop y en móvil con CPU ×4; p95 de frame 16,8 ms (desktop) y 17,8 ms (móvil) | ✅ |

**Cómo se llegó al presupuesto.**
- **Fuentes.** La primera versión cargaba Newsreader variable (normal e itálica, 123 KB) y superaba el límite. Se pasó a dos cortes estáticos, 500 romana y 400 itálica, sin pérdida visible.
- **LCP en desktop.** El LCP de escritorio es el mouse, que aparece tras la hidratación. Con `preload` (solo escritorio y sin movimiento reducido) y `fetchPriority="high"` el LCP con red lenta bajó de 2,55–2,61 s a 2,40 s.
- **Fuentes globales.** El layout global sigue precargando DM Sans y Manrope (61 KB) aunque `/v6` no las usa. Se deja así para no tocar el layout compartido; ver §12.

## 11. Limitaciones y riesgos

1. **Asset provisional.** El mouse es un dibujo original, no una fotografía de producto. Es correcto para validar el movimiento, pero no tiene la calidad final de «producto premium».
2. **Lag del producto fijo en móvil.** El mouse es `position: fixed` y se actualiza en rAF. En móviles con scroll en el hilo del compositor puede ir un frame por detrás del contenido. Se mitiga porque el recorrido corto se desvanece pronto. Hay que verificarlo en dispositivos reales con la Preview.
3. **Firefox y WebKit** solo se validan en CI, porque aquí no se pueden descargar.
4. **Página dinámica.** Lee las reseñas en cada petición, igual que la Home. Si Supabase tarda, el TTFB sube; el límite existente es de 8 s, después del cual se muestra el estado vacío.
5. **El canal derecho del 22 %** queda vacío en escritorio en las secciones 04–05, una vez que el mouse ya desapareció. Es coherente con la retícula, pero es una decisión de diseño a confirmar.
6. **Enlace «Saltar al contenido».** Lleva a `<main>`, que en `/v6` empieza con la nav propia de la ruta.
7. **Prueba de tiempos de la Home** (`v4-1`): es intermitente también en `main`. Conviene estabilizarla en una tarea aparte.

## 12. Propuestas para la Fase 2 (requieren aprobación expresa)

- **Producto final.** Fotografía o render autorizado del mouse con recorte limpio, manteniendo 60 KB o menos. Se puede añadir una variante 2x en AVIF.
- **Reseñas y FAQ.** Llevar el formulario de reseñas al lenguaje V6 (filas, radio 0, sin estrellas rellenas), reutilizando la misma API y la misma moderación.
- **Material visual.** Miniaturas de ORVENTI y LlevaKí en las filas de Material, con carga diferida.
- **Fuentes.** Cargar DM Sans y Manrope solo en las rutas que las usan, si V6 llega a ser la Home. Ahorra 61 KB en `/v6`.
- **Transición a producción.** Plan para llevar V6 a `/`:
  - SEO del nuevo H1.
  - Migración de las pruebas de la Home: se sustituyen, no se borran.
  - Redirección del tema oscuro.
  - Revisión del contenido con Alex.
- **Prueba de tiempos.** Estabilizar `v4-1-motion-visibility`, que hoy es intermitente en `main`.

## 13. Veredicto

**GO condicionado.**

El prototipo cumple la especificación visual y técnica:
- Las seis secciones.
- El mouse con un recorrido medible y reversible que no tapa títulos, CTA, nav ni el Lab en los 7 tamaños.
- El Lab sincronizado y accesible.
- El wordmark.
- Todos los presupuestos de rendimiento.
- La Home y las demás rutas intactas.

Las condiciones son:
1. Que «Portfolio cross-browser» (Firefox y WebKit) y «Website QA» pasen en el PR.
2. Que Alex revise la Vercel Preview de `/v6` en dispositivos reales, sobre todo el recorrido corto en móvil (D5).
3. Que se confirme la sustitución del asset provisional antes de cualquier paso a producción.
