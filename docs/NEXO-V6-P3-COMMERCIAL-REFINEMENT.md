# NEXO-V6-P3 · Refinamiento comercial de la Home

**Rama:** `feat/nds-v6-p3-commercial-refinement` · **Base:** `main` @ `67e4f58` (PR #30 fusionado) · **Fecha:** 2026-12-10 · **PR:** Draft, sin fusionar

## 1. Resumen

La Home deja de hablar de cómo está construida y pasa a hablar de lo que el estudio ofrece:

- Se eliminó la franja inferior del hero (Base, Hacemos, Este sitio, Cotización) sin sustituirla.
- «Medidas de esta página» se sustituyó por la sección **«Nuestros estándares de desarrollo»**, con seis principios.
- «Material» pasa a ser **«Proyectos destacados»**, con una introducción comercial. Se conservan las seis filas y sus enlaces a `/portafolio`.
- Se reformularon los textos con jerga de pruebas o de implementación, sin ocultar la información sobre WhatsApp, la moderación, el consentimiento ni el carácter de cada referencia.

El hero cinematográfico, el logotipo, NEXO monumental, el H1, el ratón premium y su recorrido K0–K4, el desvanecimiento móvil, el Laboratorio, Servicios, el Proceso, las reseñas, la FAQ, el SEO, la navegación y el portafolio de nueve referencias no cambian. Tampoco hay cambios de dependencias, API, autenticación ni base de datos.

## 2. Franja inferior del hero

- **Eliminado:** el `<ul>` «Datos del estudio» con sus cuatro elementos, su área `strip` en las dos rejillas del hero, su línea divisoria y todos sus estilos (`.strip`, `.strip li` y sus variantes de escritorio).
- **Transición hacia Servicios:**
  - Por debajo de 1024 px, el hero ya no ocupa toda la pantalla y termina tras las CTA. Antes, sin la franja, quedaba una banda vacía de unos 180 px en 768 × 1024.
  - En escritorio el hero sigue ocupando la pantalla (`min-height: 100svh`), porque el recorrido del ratón se calcula sobre su altura.
  - El margen inferior del hero pasa de 28 px a `clamp(48px, 6vw, 88px)`.
  - La parte superior de Servicios se acerca un poco: `clamp(64px, 7.5vw, 112px)` en lugar del general `clamp(80px, 10vw, 144px)`.
- **Ratón:** K0 se calcula desde la escena (`[data-v6-stage]`), que no dependía de la franja. Se midió la posición del producto en 6 tamaños, al cargar y tras un recorrido de ida y vuelta (`/home/claude/perf/k-*.json`, §7). **K0 es idéntico al píxel** en 375, 390, 768, 1024, 1440 y 1920, y el producto vuelve a K0 al regresar arriba. En escritorio el hero mide ahora lo mismo que la pantalla (antes 953 px en 1440 × 900 por la franja), así que los puntos K1 a K4 llegan unas decenas de píxeles de scroll antes. La forma del recorrido no cambia.

## 3. «Nuestros estándares de desarrollo»

- **Eliminado:** la subsección «Medidas de esta página», con su `<dl>` de cinco indicadores (anchos verificados, motores, etapas, familias tipográficas, nivel WCAG) y los estilos `.measures` y `.measure`.
- **Nueva sección** `section#estandares`, situada justo después de «Proceso de trabajo»:
  - Antetítulo: «Nuestros estándares de desarrollo».
  - H2: «Diseñamos para destacar. *Desarrollamos para durar.*» (la segunda frase, en azul eléctrico).
  - Descripción: «Cada proyecto combina diseño, ingeniería y atención a los detalles.»
  - Seis principios en una lista ordenada (`<ol>`, un `<h3>` por principio): Alto rendimiento, Seguridad, Diseño adaptable, Escalabilidad, Accesibilidad e Ingeniería de software, cada uno con el texto exacto del encargo.
- **Diseño:** el índice editorial de la propia Home. Número en cian, título en Manrope y una línea de texto, separados por las líneas de la página. No hay tarjetas, iconos, cifras ni sellos de certificación. Se muestra en 3 columnas desde 1200 px, 2 columnas desde 640 px y una lista en móvil.
- El antetítulo del Proceso pasa de «Proceso y capacidades» a «Proceso de trabajo», porque las capacidades viven ahora en la sección nueva.

## 4. «Proyectos destacados»

| Antes | Después |
|---|---|
| Antetítulo «04 Material» | «04 Proyectos destacados» |
| H2 «Referencias reales, dichas como son.» | «Transformamos ideas en *soluciones digitales.*» |
| «Aplicaciones, sistemas y sitios web desarrollados por el estudio. Sin clientes inventados ni métricas de resultados.» | «Explora algunos de los proyectos desarrollados por Nexo Digital Studio.» |
| Lista «Referencias del portafolio» | Lista «Proyectos destacados» |

Las seis filas del PR #30 se conservan con sus enlaces `/portafolio#proyecto-…` y con la naturaleza de cada referencia: «entorno Demo» en ORVENTI y «no es un cliente ni un producto entregado» en el Estudio conceptual. También se mantiene «Ver el portafolio completo →». No se tocaron ni el carrusel 3D ni `/portafolio`.

## 5. Auditoría comercial de textos

Se revisaron todos los textos visibles de la Home.

| Ubicación | Antes | Después | Motivo |
|---|---|---|---|
| Hero | Franja «Este sitio · Next.js + pruebas automáticas», «Cotización · Por WhatsApp, sin envío automático» | (eliminada) | Nota de implementación |
| Servicios, entradilla | «…Cada servicio tiene su alcance, sus entregables y su página.» | «…con un alcance y unos entregables definidos para cada servicio.» | Referencia interna a la estructura del sitio |
| Servicios, fila | «Base técnica» | «Complementos» | Jerga interna (integraciones, auditoría QA y SEO) |
| Laboratorio, entradilla | «…el trazo, su nombre y los tres datos cambian juntos. Los datos describen este mismo sitio, no a un cliente.» | «Elige una variante y mira cómo cambia su estructura. Los datos de cada una corresponden a este mismo sitio, no a un cliente.» | Describía la mecánica del componente. **Se mantiene** que los datos no son de un cliente. |
| Laboratorio · Web | «Esta página se prueba en 7 anchos…», «…se revisa con axe frente a WCAG 2.1 AA», «Se valida en tres motores: Chromium, Firefox y WebKit» | «Se adapta a 7 anchos de pantalla, del teléfono de 375 px al monitor de 1920 px», «Su accesibilidad se revisa frente a las pautas WCAG 2.1 AA», «Funciona en los motores de Chrome, Firefox y Safari» | Descripción de pruebas automatizadas. Los hechos siguen siendo verificables. |
| Laboratorio · Software | «…de este sitio exige inicio de sesión», «…políticas de seguridad por fila (RLS)» | «El panel de administración exige inicio de sesión», «La base de datos controla el acceso registro por registro» | Jerga técnica (RLS) |
| Laboratorio · Automatización | «…se valida en el servidor antes de guardarse» | «…se valida antes de guardarse» | Detalle de implementación |
| Proceso | «Proceso y capacidades» | «Proceso de trabajo» | §3 |
| Medidas | «Medidas de esta página · Comprobables en el repositorio y en sus pruebas automáticas.» | (sustituida, §3) | Documentación interna |
| Proyectos | §4 | §4 | Mensaje comercial |
| Contacto | «El mensaje de WhatsApp se abre para que lo revises; no se envía automáticamente.» | «Abrimos WhatsApp con tu mensaje listo para que lo revises y decidas enviarlo.» | Mismo contenido (nada se envía sin la persona) en tono comercial |

**Sin cambios, a propósito:**

- Las reseñas: la revisión previa, los testimonios autorizados y el consentimiento son información de privacidad.
- La FAQ: es un elemento protegido y su texto ya es comercial. Su mención de WhatsApp informa del funcionamiento del formulario.
- Las etapas del proceso y las soluciones por sector: vienen de `src/lib/content.ts`, que también usan otras páginas.
- El pie de página y el SEO.

No se añadieron clientes, métricas, certificaciones ni resultados.

## 6. Archivos modificados

- `src/components/v6/v6-sections.tsx`: sin franja, nueva `V6Standards`, «Proyectos destacados» y textos.
- `src/components/v6/v6-page.tsx`: inserta `<V6Standards />` después de `<V6Process />`.
- `src/components/v6/v6.module.css`: sin `.strip` ni `.measures`; rejilla y transición del hero; estilos `.standards`.
- `src/components/v6/lab-variants.ts`: los datos del Laboratorio, redactados para clientes.
- Pruebas: `tests/e2e/nexo-v6-p3-commercial.spec.ts` (nueva); se ajustaron `home-proposal`, `v5b-p2-portfolio` (título) y `nexo-v6-prototype` (comentario). La nueva suite se añadió a `playwright.config.ts` (mobile-375), a `playwright.browsers.config.ts` y a las rutas del flujo «Portfolio cross-browser».
- Evidencias: `docs/evidence/nexo-v6-p3/` y este informe.

## 7. QA

**Resoluciones** (capturas en `docs/evidence/nexo-v6-p3/`, `antes-*` de `main` @ `67e4f58` y `despues-*`):

| Resolución | Sin franja | Hero → Servicios (CTA → borde) | K0 antes = después | Vuelta a K0 |
|---|---|---|---|---|
| 375×667 | ✓ | Natural, hero 878 → 704 px | ✓ (129,133 · 225) | ✓ |
| 390×844 | ✓ | Natural, hero 989 → 815 px | ✓ (88,143 · 281) | ✓ |
| 430×932 | ✓ | Natural | (no medido) | (no medido) |
| 768×1024 | ✓ | Sin banda vacía, Servicios asoma en la primera pantalla | ✓ (396,188 · 330) | ✓ |
| 1024×768 | ✓ | Hero = pantalla (825 → 768 px) | ✓ (559,215 · 408) | ✓ |
| 1440×900 | ✓ | Hero = pantalla (953 → 900 px) | ✓ (786,265 · 574) | ✓ |
| 1920×1080 | ✓ | Hero = pantalla (1090 → 1080 px) | ✓ (1141,322 · 698) | ✓ |

**Capturas clave:** `despues-hero-*`, `despues-transicion-*`, `despues-estandares-{1440,390}`, `despues-proyectos-{1440,390}` y `despues-proceso-{1440,390}`, con sus equivalentes `antes-*`.

**Comprobaciones locales:**

- `npm run lint` (0 avisos), `npm run typecheck` y `next build --webpack`: correctos.
- E2E Chromium (4 proyectos), suite completa: **484 correctas, 29 omitidas y 9 fallos**. Ocho fallos eran dos aserciones de la suite nueva en cuatro proyectos: buscaban el antetítulo con texto exacto, sin contar el número del antetítulo. Se corrigieron y la suite nueva pasa entera: **31 correctas y 1 omitida** (K0 con movimiento reducido). El fallo restante es el preexistente `v4-1 › record a short real-motion browser demonstration`, que necesita `ffmpeg` y falla igual en `main` en este entorno.
- **Suite nueva** `nexo-v6-p3-commercial.spec.ts`:
  - No hay franja en el hero y los elementos protegidos siguen presentes.
  - Distancia de las CTA a Servicios entre 24 y 160 px.
  - K0 sobre su escena y vuelta a K0 (±2 px).
  - Estándares: textos exactos, sin cifras ni certificaciones, situados tras el Proceso.
  - Proyectos destacados: textos, 6 enlaces y aclaraciones.
  - Auditoría: frases internas prohibidas y textos de privacidad conservados.
  - axe WCAG 2.1 AA en el hero, Proyectos y Estándares.
  - Sin JavaScript.
- **Firefox y WebKit:** no se pueden descargar en este entorno. Se validan con «Portfolio cross-browser», que incluye la suite nueva (§9).

**Rendimiento** (laboratorio: build de producción, red de 1,6 Mbps, 150 ms de latencia, sin caché, 5 muestras, mediana):

| Configuración | FCP antes → después | LCP antes → después | CLS | JS |
|---|---|---|---|---|
| / 1440×900 | 1136 → 1088 ms | 1636 → **1636** ms | 0,00006 → 0,00006 | 261,7 → 262,3 KB |
| / 390×844, CPU ×4 | 1256 → 1196 ms | 1612 → **1628** ms | 0 → 0 | 254,1 → 254,2 KB |

El elemento LCP sigue siendo el ratón. Las variaciones están dentro del ruido entre muestras, no se descargan imágenes nuevas y el JS crece menos de 1 KB.

## 8. Riesgos residuales

1. En escritorio el hero mide ahora exactamente la pantalla, así que K1–K4 empiezan unas decenas de píxeles de scroll antes. La forma del recorrido y K0 no cambian.
2. «Funciona en los motores de Chrome, Firefox y Safari» resume lo que validan los flujos de Chromium, Firefox y WebKit. WebKit es el motor de Safari, pero no se probó Safari en un dispositivo real.
3. «Su accesibilidad se revisa frente a las pautas WCAG 2.1 AA» describe una revisión automatizada con axe, no una certificación.
4. Los principios son compromisos de método, sin cifras. Si en el futuro se quieren métricas (por ejemplo, LCP), deberán venir de mediciones de campo.

## 9. CI y Preview

Se completa al abrir el PR: «Website QA» (Chromium), «Portfolio cross-browser» (Firefox y WebKit) y la Preview de Vercel.

## 10. Reversión

Basta con revertir el commit de squash. El cambio está aislado en `src/components/v6/` y en las pruebas, sin datos, API ni dependencias.
