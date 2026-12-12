# Nexo Digital City · Corrección de integración y compatibilidad

R3 actualiza el PR Draft #38 desde R2 (`2164710e244c`). La comparación previa a la ciudad usa `main` (`025603873b8c`). Los WebP, los trazados, las coordenadas y los materiales aprobados siguen siendo los de R2.

## Diagnóstico y correcciones

| Caso | Hallazgo | Corrección y comprobación |
| --- | --- | --- |
| H01 | Los seis detalles eran `section` anidadas. Una estaba visible y las cinco inactivas se contabilizaban como secciones editoriales ocultas. Tampoco llevaban el marcador de exclusión que exige el prototipo. | La ciudad conserva su `section` pública con `data-motion="off"`. Los detalles son grupos con encabezado y `aria-labelledby`. Se mantiene `aria-describedby` en el radio. Las pruebas editoriales y de visibilidad sin JavaScript prueban el contrato original. |
| H02 | WebDriver entregó ArrowRight a Emprendimiento en WebKitGTK, pero WebKit dejó ese radio marcado. El comportamiento nativo de las flechas al llegar al extremo varía por motor. | El grupo maneja las flechas con salto circular y usa la activación y el foco de los radios nativos. En WebKitGTK se verificaron ambos extremos y Tab hasta `/soluciones`. Con JavaScript desactivado siguen disponibles la selección nativa y la barra espaciadora. El salto circular usa el controlador. |
| H03 | R2 llamaba `decode()` al hidratar, incluso antes de que el navegador solicitara un WebP diferido. Un rechazo del núcleo descartaba las seis promesas. El desplazamiento a `#soluciones` podía ocurrir después de ese primer intento. | R3 escucha la carga de la imagen y recoge también las imágenes que ya están en caché. Solo intenta decodificar imágenes completas con ancho natural. Habilita cada SVG al tener sus dos extremos disponibles. Al bloquear Logística y simular un rechazo de decodificación temprana, WebKitGTK pasó de 0 a 5 rutas preparadas. La ruta del recurso fallido permaneció oculta. |
| H04 | El centro de algunos controles quedó fuera del viewport al dejar el desplazamiento implícito a WebDriver tras redimensionar. Esto se reprodujo en el tramo de escritorio tanto en R2 como en R3 antes de centrar el control. La prueba R2 usaba un contexto nuevo que perdía las opciones táctiles de los proyectos. | El radio ocupa y recibe la interacción de toda su etiqueta. En móvil y tablet el mapa, las celdas del menú y el detalle conservan sus filas al cambiar de sector. La prueba conserva el contexto táctil del proyecto y desplaza el control al centro antes del toque o clic real. Verifica la selección, el detalle, la geometría exacta del menú y el desbordamiento en los 13 anchos. |
| H05 | El ratón viajero calcula el final de su recorrido a partir del inicio de Material, antes de la ciudad. El asistente ya tenía tratamiento para transiciones atascadas en WebKit antes de R2. | Se ejecutaron las pruebas ya existentes en una compilación separada de `main` y en R3. La corrección del área de interacción se limita a los radios de la ciudad. El ratón viajero, el asistente y los workflows conservan su código. |

La descarga de los logs y artefactos de Actions devolvió HTTP 403 en el almacenamiento de GitHub. El diagnóstico combina los casos y recuentos facilitados para el CI de R2 con reproducciones instrumentadas. Las intermitencias restantes no se pueden clasificar individualmente con esos datos. [Checks de R2 y R3](https://github.com/Derzam/NEXO-DIGITAL/pull/38/checks)

## Pruebas dirigidas

- **Chromium 156, Playwright.** 34 pruebas pasaron. Las dos exclusiones ya presentes reservan el barrido del ratón al proyecto más ancho. Se reprodujeron en R2 cuatro fallos de H01 entre móvil y escritorio, con cinco secciones ocultas en cada prueba sin JavaScript. En R3 las seis ejecuciones equivalentes en móvil, tablet y escritorio pasaron con esas mismas aserciones. También pasaron axe, los cambios rápidos, la carga parcial y el recorrido sin JavaScript de 320 a 2560 px.
- **WebKitGTK 2.54.3, WebDriver.** Pasaron 12 clics en el mapa y el menú, el salto circular con foco, Tab al enlace, 78 clics en 13 anchos con scripts bloqueados y un toque nativo emulado. En anchos de hasta 960 px el menú conservó sus coordenadas y dimensiones tras la selección. [Resultados de WebKit](evidence/nexo-v6-p4-c-r3/webkit.json)
- **Firefox ESR 153.5.1, WebDriver.** Pasaron la selección desde mapa y menú, las flechas, el toque y la barra espaciadora. También pasó el barrido sin scripts. Firefox mantuvo un ancho mínimo de ventana de 500 px en este ejecutor. [Resultados de Firefox](evidence/nexo-v6-p4-c-r3/firefox.json)
- **H05.** Las pruebas dirigidas del asistente y del ratón pasaron en `main` y R3. En WebKitGTK, las posiciones del ratón coincidieron entre `main`, R2 y R3 en las cuatro muestras de desplazamiento, a 390 y 1440 px. En los ocho puntos muestreados del recorrido por la Home, el asistente se asentó sin cubrir controles en las tres versiones. Esto descarta una regresión en las condiciones reproducidas. No permite atribuir cada intermitencia de CI a una causa previa. [Comparación de WebKitGTK](evidence/nexo-v6-p4-c-r3/webkit-h05.json)
- **Composición.** Se compararon 21 cajas visibles, sus colores y rutas de imagen en el estado inicial de R2 y R3. Coincidieron a 390, 768 y 1440 px. El build de producción, lint y TypeScript pasaron.

La suite completa de GitHub Actions es la validación de referencia para los perfiles Playwright de Firefox y WebKit. Las pruebas locales de WebKitGTK y Firefox ESR se hicieron con WebDriver y no sustituyen ese CI.

## Presupuesto de rendimiento

Se alternaron tres cargas frías de R2 y R3 por ancho en Chromium 156, con la misma compilación de producción, caché desactivada, CPU ×2, 40 ms de latencia añadida y bajada de 10 Mbit/s. La transferencia se midió al cargar la Home y al llegar a la ciudad.

| Ancho | Mediana inicial R2 → R3 | Mediana tras llegar a la ciudad R2 → R3 |
| --- | --- | --- |
| 1440 | 601 472 → 601 324 B totales y 284 181 → 283 994 B de JavaScript | 1 101 691 → 1 101 687 B totales |
| 390 | 459 537 → 459 520 B totales y 218 369 → 218 317 B de JavaScript | 1 070 113 → 1 070 109 B totales |

Los siete WebP suman **196 572 B**. En ambas versiones se midieron **0 B** de WebP de la ciudad en la carga inicial y **196 572 B** al llegar a la sección. El CLS mediano se mantuvo en 0,00033 en escritorio y 0 en móvil. El LCP y las tareas largas compartieron recursos con las pruebas locales, así que sus cifras quedan como observaciones de laboratorio. [Datos de las 12 cargas](evidence/nexo-v6-p4-c-r3/performance.json)
