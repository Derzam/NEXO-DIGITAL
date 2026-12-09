# NDS-V5B — Portafolio editorial premium

Fecha: 2026-12-09 · Rama: `feat/nds-v5b-editorial-portfolio` · Estado: **BORRADOR — sin merge ni despliegue**

Alcance exclusivo: `/portafolio`. No se modifican Home, `ProjectShowcase` (usado en `/servicios`), header, footer, APIs, Supabase, reseñas, WhatsApp, SEO global ni tokens.

## Fase A — Auditoría

**Reutilizable:** `pendingPageMetadata` (noindex), `InteriorShell`, `InteriorCta`, `PortfolioPreview`, `whatsappUrl`, capturas `orventi.webp` y `llevaki.webp`, Manrope/DM Sans y tokens de color.

**Adaptado de la referencia (`elias-author-hero.tsx`):**

| Pieza original | Adaptación Nexo |
| --- | --- |
| Nombre ELIAS / MONROE en capas | NEXO (claro, atrás) / DIGITAL (azul `#2164e8`, delante) + STUDIO en contorno |
| Retrato delante del nombre | Escena tecnológica: ventana de ORVENTI Demo (entre capas) y vista móvil de LlevaKí recortada de su captura |
| `MaskedWord` (Motion) | Máscaras por letra con animación CSS; kerning de Manrope 800 medido (X→O −0.03em, T→A −0.02em) y devuelto como margen |
| `InkSplash` | Cortina CSS breve (≈2,1 s), una vez por sesión, `pointer-events: none`, se omite con tecla/clic, desactivada con movimiento reducido |
| Spotlight de tinta | Foco circular que cambia las letras sólidas por su contorno (filtro SVG por silueta) y revela NEXO a través de las pantallas |
| `InkCursor` | Anillo azul/cian que acompaña al cursor nativo (no lo oculta), solo con puntero fino |
| `FeaturedBook` | `ProjectCard3D`: cubierta (captura), lomo, canto, página interior y respaldo; gira hacia el puntero y se abre como libro |
| `TomorrowLetter` | Metodología Analizamos → Diseñamos → Desarrollamos → Validamos con aparición ligada al scroll (CSS `view()`) |
| Navbar propio | No se usa: se conservan `ProposalHeader` y `ProposalFooter`, sin `<main>` adicional |

**Riesgos detectados:** fuente variable con contornos superpuestos (resuelto con filtro SVG en vez de `text-stroke`); diferencias de hidratación al marcar la intro (resuelto con hoja de estilos adoptada); 3D dentro de contenedor con scroll; legibilidad de texto sobre capturas claras (DIGITAL en azul de marca por delante de las pantallas).

## Decisiones de arquitectura

- **Sin dependencia `motion`.** Todo el movimiento es CSS + dos componentes cliente pequeños. `package.json` y lockfile sin cambios.
- `page.tsx` sigue siendo Server Component. Componentes cliente: `PortfolioMotion` (intro, profundidad, foco, cursor — variables CSS en `requestAnimationFrame`, sin estado React por movimiento) y `ProjectCarousel`/`ProjectCard3D`.
- Carrusel: fila con `scroll-snap` (tacto y teclado nativos, funciona sin JS); JS añade contador `aria-live`, indicadores, flechas y teclas ←/→. No avanza solo.
- Composición de escritorio (≥1200 px) en unidades `--u` (1280 de ancho / 760 de alto) con `container-type: size`; móvil y tablet con rejilla apilada propia.
- Contenido V5-A reorganizado: criterios «Qué observar…» bajo el carrusel, «Estudio conceptual» como tercera diapositiva, «Casos de estudio reales» dentro de Enfoque de trabajo.

## Alternativas descartadas

- Integrar Motion para resortes: +~40 KB de JS cliente para efectos que CSS resuelve.
- Cortina de intro a pantalla completa que bloquea el scroll (como la referencia): descartada por foco/usabilidad.
- Autoavance del carrusel: descartado por accesibilidad (WCAG 2.2.2).

## Pendiente

- Validación en Safari/WebKit y Firefox reales (Firefox no tiene `animation-timeline`: la metodología se muestra estática).
- Medición de campo (CrUX/Vercel Speed Insights) tras un Preview: las cifras del PR son de laboratorio local.
- Aprobación visual del propietario antes de merge.
