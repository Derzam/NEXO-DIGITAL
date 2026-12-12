# Nexo Digital City · Integración de la variante C

La Home muestra Nexo Digital City en `/#soluciones`, dentro de `V6Material`, después de las carpetas de proyectos. `/v6` comparte esa composición y `/digital-city-preview` conserva su acceso aislado con la misma ciudad. La base de comparación es `025603873b8c9dec74960056d36a2b818109a68e` de `main`.

## Acabado

- Los siete WebP de R1 conservan sus edificios, coordenadas, materiales y colores. El navegador solicita las imágenes de forma diferida. Con JavaScript, el SVG de cada distrito aparece cuando el edificio y el núcleo se han decodificado. Un fallo de imagen oculta la conexión afectada y deja disponibles los controles, el texto y el enlace.
- En escritorio, la etiqueta Profesionales conserva su posición bajo el edificio y gana 8 px de separación. En tablet y móvil los nombres siguen en el menú inferior.
- Un grupo de radios nativos gobierna el control activo, el edificio, la ruta SVG y el detalle. Las transiciones duran de 350 a 400 ms. Con movimiento reducido se desactivan. Sin JavaScript se puede recorrer y seleccionar la ciudad con los mismos controles, y las conexiones se renderizan junto con el resto del contenido.
- Los radios ocupan los límites de sus etiquetas para que la detección de colisiones existente del asistente los reconozca. Se verificaron los seis destinos desde edificios y controles con el asistente activo. Durante el desplazamiento, el asistente puede cruzar brevemente el texto mientras se recoloca.
- Los seis títulos y textos se leen de `industries` en `src/lib/content.ts`. Cada distrito conserva su enlace a `/soluciones`.

## Evidencias de la Home

| Dispositivo | Captura | Recorrido |
| --- | --- | --- |
| Escritorio | [1440 × 1080](evidence/nexo-v6-p4-c-r2/desktop.png) | [MP4](evidence/nexo-v6-p4-c-r2/desktop.mp4) |
| Tablet | [768 × 1180](evidence/nexo-v6-p4-c-r2/tablet.png) | [MP4](evidence/nexo-v6-p4-c-r2/tablet.mp4) |
| Móvil | [390 × 940](evidence/nexo-v6-p4-c-r2/mobile.png) | [MP4](evidence/nexo-v6-p4-c-r2/mobile.mp4) |

## Validación

La prueba `tests/e2e/nexo-digital-city.spec.ts` comprueba selección en ambos puntos de entrada, texto, enlace, teclado, movimiento reducido, falta de una imagen y el estado final tras varios cambios rápidos. Comprueba además que cada distrito cabe sin JavaScript a 320, 375, 390, 430, 768, 960, 961, 1024, 1280, 1440, 1536, 1920 y 2560 px. Axe evaluó las reglas A y AA de WCAG 2.0, 2.1 y 2.2 aplicables a la ciudad.

La tanda final de 10 regresiones de Chromium pasó en la Home, Servicios, Digital Lab, carpetas, Portafolio y asistente. Incluyó axe WCAG 2.1 AA sobre la Home, navegación de la galería, selección de las referencias dentro de las carpetas, sincronización del Laboratorio, carrusel del Portafolio y apertura y cierre del asistente. La tanda inicial en paralelo se interrumpió al recompilar el servidor. Se repitió en un servidor nuevo para aislar el resultado final.

La suite de la ciudad también se añadió a la configuración de Playwright para Firefox y WebKit. Los workflows existentes conservan su configuración.

| Motor | Resultado local |
| --- | --- |
| Chromium 156 | Seis distritos desde edificios y menú con ratón y tacto emulado. Teclado, movimiento reducido, espera de imágenes, cambios rápidos, axe, enlaces y matriz de anchos sin JavaScript. |
| Firefox ESR 153.5.1 | Seis distritos, teclado, tacto de WebDriver, axe y matriz de anchos. [Resultados](evidence/nexo-v6-p4-c-r2/firefox.json) |
| WebKitGTK 2.54.3 | Seis distritos desde ambos grupos de etiquetas, sincronización visual, axe y matriz de anchos en MiniBrowser. [Resultados](evidence/nexo-v6-p4-c-r2/webkit.json) |

WebKitGTK cubre el motor en Linux. En este entorno no se pudo confirmar la entrada nativa de teclado y tacto de WebKit. Ambas se comprobaron en Chromium y Firefox y quedan incluidas en la suite de Playwright para WebKit. Safari en un dispositivo iOS sigue pendiente.

## Rendimiento de la Home

Builds de producción de Next.js con el mismo lockfile y las mismas fuentes variables de Fontsource en ambos lados, ya que el entorno no pudo descargar Google Fonts. Chromium 156, contextos fríos, CPU ×2, latencia añadida de 40 ms y bajada de 10 Mbit/s. Se alternó el orden de los builds y se tomaron tres muestras por ancho. Se registraron dos cortes, al completar la pausa inicial y después de desplazar la página a `#soluciones`. Los bytes transferidos incluyen encabezados HTTP y recursos del mismo origen registrados por Resource Timing. Las tareas largas son las entradas de al menos 50 ms de Long Tasks API.

| Ancho | Métrica | `main` | R2 |
| --- | --- | ---: | ---: |
| 1440 | LCP | 1416 ms | 852 ms |
| 1440 | CLS | 0,0003 | 0,0003 |
| 1440 | Transferencia inicial / tras desplazamiento | 597 374 / 905 992 B | 601 472 / 1 101 691 B |
| 1440 | JavaScript inicial / tras desplazamiento | 283 329 / 563 745 B | 284 181 / 563 830 B |
| 1440 | Tareas largas iniciales / acumuladas | 5 / 8 | 5 / 8 |
| 1440 | Duración total de tareas largas inicial / acumulada | 667 / 962 ms | 603 / 866 ms |
| 390 | LCP | 980 ms | 904 ms |
| 390 | CLS | 0 | 0 |
| 390 | Transferencia inicial / tras desplazamiento | 455 577 / 874 414 B | 459 537 / 1 070 113 B |
| 390 | JavaScript inicial / tras desplazamiento | 217 659 / 563 745 B | 218 369 / 563 830 B |
| 390 | Tareas largas iniciales / acumuladas | 3 / 4 | 3 / 4 |
| 390 | Duración total de tareas largas inicial / acumulada | 243 / 382 ms | 300 / 406 ms |

Los siete WebP suman 196 572 bytes y se descargaron al llegar a la sección. El aumento inicial mediano fue de unos 4 KiB de transferencia total y menos de 1 KiB de JavaScript. Los recuentos medianos de tareas largas y el CLS permanecieron estables. El LCP y la duración de las tareas variaron entre repeticiones. Las medianas de laboratorio no establecen un cambio en las métricas de campo. [Datos de las 12 cargas](evidence/nexo-v6-p4-c-r2/performance.json)
