# NDS-SOLUTIONS-CONSOLIDATION-01

La presentación por sectores vive en Nexo Digital City, en `/#soluciones`. La ruta anterior devuelve HTTP 308 directamente a ese ancla. Cada distrito abre una consulta de WhatsApp con su nombre comercial en el mensaje precargado. El visitante revisa el mensaje y decide si lo envía.

## Inventario

| Referencia | Cambio |
| --- | --- |
| `next.config.ts` y `src/lib/premium-routes.ts` | `SOLUTIONS_HREF` centraliza el ancla y el destino del 308 junto al precedente de Servicios. |
| `proposal/header.tsx`, `proposal/footer.tsx`, `site-header.tsx`, `site-footer.tsx` | Navegación interior y heredada, incluidos los menús móviles, enlaza directamente a la Home. |
| `v6/v6-sections.tsx`, `proposal/refined-sections.tsx` | Menú y pie editorial, más el enlace de la composición de referencia, usan el mismo destino. |
| `digital-city/digital-city.tsx` | El enlace «Consultar solución» usa `whatsappUrl` y conserva el icono y el estilo de R3. |
| `src/app/sitemap.ts`, `scripts/qa/verify-live-seo.mjs` | El catálogo sale del inventario indexable. La comprobación SEO verifica el 308 como contrato separado. |
| `scripts/qa-v4*` y `tests/e2e` | Capturas y pruebas de rutas se ajustan al catálogo retirado. Se conserva la cobertura de navegación interior, movimiento, descubrimiento de servicios, SEO y accesibilidad. Las menciones históricas en informes previos se mantienen. |

## Componentes y efecto comercial

Se retiran la página de catálogo, `IndustryPreview`, sus seis interfaces de ejemplo, `ServiceDecisionGuide` y los selectores exclusivos de ambos. La auditoría de consumidores confirmó que se renderizaban únicamente en el catálogo. Se conserva `InteriorCta`, que sigue presente en Nosotros, Portafolio y los detalles de Servicios. También permanecen los estilos compartidos y las demostraciones de las fichas de Servicios.

La guía ofrecía tres preguntas por objetivo y enviaba a sitios corporativos, sistemas web y automatización. Al retirarla se pierde esa orientación editorial reunida en un solo bloque. La galería de Servicios ya enlaza a las tres fichas y la ciudad aporta una entrada por sector con contexto precargado. La guía no se trasladó a otra sección. Cambiará la ruta de entrada de visitantes que llegaban desde buscadores o marcadores. Todavía no hay datos de conversión posteriores al cambio.

## SEO

Se retiran los metadatos propios del catálogo. El destino usa la canonical, los metadatos sociales y los datos de organización de la Home, con canonical sin fragmento. Las migas de las fichas de Servicios y las demás rutas públicas conservan sus destinos. El sitemap pasa de 13 a 12 URLs y mantiene los nueve detalles de Servicios. Durante el recrawl el buscador puede mostrar la URL anterior aunque ya responda con 308.

## Evidencia

| Perfil | Captura desde el acceso antiguo |
| --- | --- |
| Escritorio 1440 × 1080 | [Consultar solución](evidence/nds-solutions-consolidation-01/escritorio.png) |
| Tablet 768 × 1180 | [Consultar solución](evidence/nds-solutions-consolidation-01/tablet.png) |
| Móvil 390 × 940 | [Consultar solución](evidence/nds-solutions-consolidation-01/movil.png) |

## Validación

El build de producción local confirmó `308 Location: /#soluciones` y 12 entradas de sitemap. Las pruebas de la ciudad comprueban los seis mensajes desde mapa y menú, el paso a WhatsApp con respuesta simulada, Atrás y Adelante, selección sin JavaScript entre 320 y 2560 px, teclado, tacto emulado y axe WCAG AA. Las pruebas de movimiento que usaban el catálogo pasan a Nosotros y mantienen las comprobaciones de revelado, duración de transición y foco. Las comprobaciones dirigidas de navegación y sitemap, historial y revelado pasaron en los tres tamaños locales de Chromium.

El inventario de Website QA incluye 15 ejecuciones de la ciudad en Chromium, 10 en Firefox y 15 en WebKit. El perfil de omisiones previstas permanece intacto y no incluye ninguna prueba de la ciudad.

El estado del Quality Gate y los informes consolidados se publican en Website QA. [Ejecución de la rama](https://github.com/Derzam/NEXO-DIGITAL/actions/workflows/website-qa.yml?query=branch%3Afeat%2Fnds-solutions-consolidation-01)

[![Website QA](https://github.com/Derzam/NEXO-DIGITAL/actions/workflows/website-qa.yml/badge.svg?branch=feat%2Fnds-solutions-consolidation-01)](https://github.com/Derzam/NEXO-DIGITAL/actions/workflows/website-qa.yml?query=branch%3Afeat%2Fnds-solutions-consolidation-01)
