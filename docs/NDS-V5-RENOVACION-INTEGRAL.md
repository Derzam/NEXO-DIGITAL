# Nexo Digital Studio — Renovación integral V5

Fecha de preparación: 2026-12-09
Repositorio: `Derzam/NEXO-DIGITAL`
Rama de propuesta: `feat/nds-v5-conversion-foundations`
Estado: **BORRADOR — SIN APROBACIÓN DE PRODUCCIÓN**

## Objetivo

Evolucionar la web corporativa hacia una experiencia premium, rápida, accesible y orientada a oportunidades comerciales, conservando identidad visual y funcionalidades existentes. Las mejoras se separan para evitar una reescritura integral sin validaciones.

## Hallazgos confirmados en el código de `main`

- Next.js 16.4.3, React 19.2 y TypeScript; navegación pública más rutas de nueve servicios.
- Home cinematográfica con CTA a WhatsApp, servicios por categorías, soluciones, metodología, reseñas y FAQ.
- Portafolio con referencias de ORVENTI y LlevaKí (capturas de demostración). El contenido anuncia futuros casos verificados; no confundir referencias con resultados atribuibles a clientes.
- Blog editorial en preparación; tanto Blog como Portafolio usan `noindex` y están fuera del sitemap.
- Formulario de cotización únicamente prepara un enlace de WhatsApp. No realiza envío ni almacenamiento servidor.
- Hay arquitectura de pruebas Playwright, axe, SEO, Home y movimiento reducido.
- Está documentado `https://nexodigitalstudio.net` como dominio oficial, pero **no se consiguió abrir el sitio público en esta sesión**; no se verificaron visualmente ni sus Core Web Vitals de campo ni las respuestas HTTP reales.
- La matriz `docs/ACCEPTANCE.md` mantiene validaciones comerciales pendientes y debe revisarse antes de publicar material nuevo.

## V5-A — Mejoras preparadas en esta rama

1. Nueva guía por objetivos (web, sistemas, automatización) en Servicios y Soluciones.
2. Tarjetas editoriales responsive con enlaces descriptivos, estados de foco y contraste sobre la identidad oscura.
3. Portafolio: contexto explícito de cómo leer referencias demostrativas sin inventar métricas comerciales.
4. Nosotros: claridad de alcance, revisiones y transferencia de conocimientos.
5. Contacto: ayuda para estructurar una solicitud de presupuesto; se preserva íntegro el formulario y su mensaje exacto de WhatsApp.
6. Blog: enlaces útiles a las fichas de servicios mientras no existan publicaciones aprobadas; conserva `noindex`.
7. Suite Playwright nueva para comprobar enlaces de descubrimiento, textos y semántica comercial.

**No se tocan** Home, imágenes, logotipo, admin, API, Supabase, autenticación, reseñas, almacenamiento, WhatsApp, analytics, middleware, SEO, robots, sitemap o variables de producción.

## V5-B — Rediseño visual de portada y sistema de marca (pendiente)

- Capturar el sitio real en escritorio 1440, tablet 768 y móvil 390 y 375, antes de editar.
- Auditar jerarquía, densidad, contraste, claridad de mensaje, scroll y distancia entre elementos.
- Proponer y evaluar una evolución visual en la línea oscura y cinematográfica ya aprobada: tipografía editorial, tarjetas distintivas, fotografía/3D original, microinteracciones útiles y CTA coherentes.
- Rediseñar Home y componentes globales con una línea base de capturas V5; no usar comparaciones pixel-perfect de V4 como criterio de aceptación de un rediseño deliberado.
- Validar `prefers-reduced-motion`, foco y visibilidad sin JavaScript.

## V5-C — Contenidos y prueba social (pendiente)

- Convertir referencias en estudios de caso solo con datos verificables y permisos de publicación.
- Publicar artículos originales y validados antes de indexar Blog.
- Verificar testimonios y no fabricar resultados, cifras ni logos.
- Completar avisos de privacidad, responsable, números de contacto y aceptación comercial de `docs/ACCEPTANCE.md`.
- Definir métricas de conversión sin almacenar datos personales innecesarios.

## V5-D — Calidad y entrega (pendiente)

- Ejecutar `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` y `npm run test:e2e`.
- Probar Safari/WebKit, Chromium, Firefox, teclados, lectores de pantalla y dispositivos reales.
- Validar navegación y contenidos en 375, 390, 430, 768, 1024, 1440 y 1920 px; cero overflow horizontal.
- Medir LCP, CLS e INP con datos adecuados, accesibilidad WCAG y regresiones.
- Verificar dominio, sitemap, canonical, indexación y redirección www en la versión pública.
- Revisar Preview y aprobación de propietario antes de merge y despliegue.

## Limitaciones actuales

Los cambios V5-A fueron preparados mediante el conector GitHub. La red del entorno de ejecución no permitió clonar el repositorio y el acceso web a producción tampoco respondió. **No se han ejecutado** lint, typecheck, build, Playwright ni comparaciones visuales; no afirmar PASS. El PR debe permanecer Draft hasta validar en un entorno con dependencias instaladas, obtener capturas y revisar aceptación comercial.

## Criterio de decisión

**GO para revisión de código y pruebas. NO-GO para fusión o producción**, hasta que CI, QA visual, comprobaciones de accesibilidad y aceptación comercial estén completas.
