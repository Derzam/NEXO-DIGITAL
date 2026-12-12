# Nexo Digital City · Variante C

**GO para revisión visual.** La ruta `/digital-city-preview` está aislada de la Home, sin enlaces desde la navegación y con `noindex, nofollow`. La integración queda pendiente de aprobación.

## Recorrido

Logística aparece seleccionada al entrar. Pulsa un edificio o su nombre para cambiar de distrito. El edificio, el trazado SVG hacia NEXO, el control y el texto responden al mismo selector de radio nativo. Con teclado, Tab entra al grupo, las flechas cambian de sector y Tab avanza al enlace de soluciones. La ruta conserva `#soluciones`, los títulos y textos de `industries` en `src/lib/content.ts` y el destino `/soluciones`.

En escritorio el detalle se abre dentro del menú. En tablet y móvil la ciudad precede a los controles y al detalle. Siete WebP transparentes conservan perspectiva, texturas y sombras sin un motor 3D adicional. La iluminación y las conexiones cambian en 400 ms. El movimiento reducido desactiva las transiciones y animaciones.

| Pantalla | Captura completa | Recorrido de los seis sectores |
| --- | --- | --- |
| Escritorio 1440 × 960 | [PNG](evidence/nexo-v6-p4-c-r1/desktop.png) | [MP4](evidence/nexo-v6-p4-c-r1/desktop.mp4) |
| Tablet 768 × 1024 | [PNG](evidence/nexo-v6-p4-c-r1/tablet.png) | [MP4](evidence/nexo-v6-p4-c-r1/tablet.mp4) |
| Móvil 390 × 844 | [PNG](evidence/nexo-v6-p4-c-r1/mobile.png) | [MP4](evidence/nexo-v6-p4-c-r1/mobile.mp4) |

## Verificación local

- Playwright en Chromium verificó los seis sectores desde edificios y menú, ratón en escritorio, tacto emulado en tablet y móvil, flechas, foco del enlace y ausencia de animaciones con movimiento reducido.
- Sin desbordamiento horizontal en 390, 768 y 1440 px y en la prueba sin JavaScript a 320, 375, 430, 960, 961, 1024, 1280, 1920 y 2560 px. La captura completa de tablet incluye 20 px de desplazamiento vertical.
- axe-core no detectó infracciones WCAG 2.0/2.1 A y AA en el estado inicial de la sección en las tres vistas. Queda pendiente la revisión manual con lector de pantalla y dispositivos físicos.
- Lint, TypeScript y build de producción de Next.js pasaron. Por restricciones de acceso a Google Fonts, la compilación local usó fuentes variables de las mismas familias desde Fontsource.

## Rendimiento

Los siete WebP suman **196 572 bytes** en disco. La ciudad se renderiza en servidor con HTML y CSS, sin componente cliente propio, bucles de animación ni WebGL adicional.

En el servidor local de producción, Resource Timing registró 15 scripts externos iniciales con **214 405 bytes** de cuerpo comprimido y 686 667 bytes descomprimidos. A los 1,2 s del primer clic el total acumulado comprimido era de **492 557 bytes**. Estas cifras incluyen el entorno compartido de Next.js. El asistente global permanece montado y oculto en esta ruta. Conviene revisar la carga diferida compartida antes de integrar la ciudad.

La mediana del LCP en tres contextos nuevos por ancho, a 900 px de alto, fue de **252 ms** en 1440 px, **244 ms** en 768 px y **192 ms** en 390 px. Las mediciones locales sin limitación de red o CPU sirven de referencia para este prototipo. El rendimiento real en producción requiere mediciones de campo.
