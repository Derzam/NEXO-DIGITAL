# NDS-PORTFOLIO-TYPOGRAPHY-FIX-01

## Diagnóstico

En `/portafolio`, el tamaño de los verbos se calculaba a partir del ancho de la ventana. A partir de 1024 px, la fila reserva 72 px para el número, hasta 360 px para la descripción y 64 px para los dos espacios entre columnas. A 1024 px, el título recibe 402 px en Chromium, pero «DESARROLLAMOS», con Manrope a 67,584 px y un espaciado de −0,05 em, ocupa 551,2 px. La máscara recorta los 149,2 px sobrantes. A 1280 px corta parte de la última S. A 1536 px y por encima vuelve a crecer el texto aunque el contenedor editorial ya alcanzó su ancho máximo. En 320 px también se recorta porque el mínimo móvil de 28 px supera lo que admite la columna de 194 px. «ANALIZAMOS» sobresalía 9,2 px a 1024 px.

La medición del `Range` del texto permitió reproducir el defecto aunque el documento completo careciera de desplazamiento horizontal.

## Corrección

La máscara de «ANALIZAMOS» y «DESARROLLAMOS» limita su tamaño mediante la medida real de la columna del verbo (`cqi`). Usa las proporciones de 6,2 em y 8,6 em, respectivamente, con una reserva de 2 px. Las proporciones tienen en cuenta el ancho de Manrope, Arial y el espaciado existente. El tamaño original actúa como máximo. «DISEÑAMOS» y «VALIDAMOS» conservan su tamaño original en toda la matriz, y «ANALIZAMOS» solo se ajustó a 1024 px en los anchos medidos.

`white-space: nowrap` mantiene cada verbo en una sola línea. `overflow: clip` conserva la máscara y evita que esta actúe como el contenedor de scroll más cercano. Así la revelación del título toma como referencia el desplazamiento de la página en motores compatibles. Los rangos de animación, el contorno SVG de las filas pares y los nombres accesibles conservan sus definiciones.

## Mediciones en Chromium

Anchos CSS en píxeles medidos con Playwright sobre `fcbe93d` y sobre el cambio, con movimiento reducido y las fuentes ya cargadas. El ancho del texto viene del `Range`. Un excedente positivo indica recorte.

| Ventana | Máscara | Ancho antes | Ancho después | Excedente antes | Excedente después |
|---:|---:|---:|---:|---:|---:|
| 320 | 194 | 228,4 | 178,3 | +34,4 | −15,7 |
| 375 | 249 | 232,5 | 232,5 | −16,5 | −16,5 |
| 390 | 264 | 241,6 | 241,6 | −22,4 | −22,4 |
| 430 | 304 | 266,5 | 266,5 | −37,5 | −37,5 |
| 768 | 618 | 476,0 | 476,0 | −142,0 | −142,0 |
| 1024 | 402 | 551,2 | 365,6 | +149,2 | −36,4 |
| 1280 | 658 | 688,9 | 616,7 | +30,9 | −41,3 |
| 1440 | 784 | 775,1 | 738,9 | −8,9 | −45,1 |
| 1536 | 784 | 826,7 | 734,8 | +42,7 | −49,2 |
| 1920 | 784 | 848,2 | 733,1 | +64,2 | −50,9 |
| 2560 | 784 | 848,2 | 733,1 | +64,2 | −50,9 |

## QA

La regresión añadida a la suite de Playwright recorre los 11 anchos una vez por motor. Comprueba que cada palabra esté en una línea, compara su rectángulo de texto y los límites de tinta de sus glifos extremos con la máscara, y verifica la separación con la descripción y el ancho desplazable de la página. Una segunda prueba verifica la revelación al entrar, su estado al salir por arriba y su reversión al volver por debajo, además de la variante de movimiento reducido. Los motores sin `animation-timeline: view()` muestran el texto completo de forma estática.

- Chromium 156.0.8078.79 con Playwright. 36 pruebas correctas y 6 omisiones previstas por perfil en las suites del portafolio. Pasaron la matriz de geometría, la revelación, la navegación y los enlaces, el carrusel 3D, los filtros, la CTA, `noindex` y axe WCAG AA en escritorio y móvil.
- Firefox ESR 153.9.0 con GeckoDriver. Los cuatro verbos caben en los 11 anchos, sin superposición ni desbordamiento, tanto en modo habitual como con movimiento reducido. En esta versión la línea temporal de scroll carece de soporte y los títulos permanecen visibles. Axe WCAG AA completó la página sin infracciones.
- WebKitGTK 2.54.3 con MiniBrowser en Debian. Las mediciones del DOM pasaron en los 11 anchos con animaciones activadas y con movimiento reducido. La revelación avanzó al entrar, completó su recorrido al salir y volvió al estado inicial al invertir el scroll. Axe WCAG AA completó la página sin infracciones. Esta prueba cubre WebKitGTK en Linux.
- Pasaron `npm run lint`, `npm run typecheck`, `npm run build` y `git diff --check`. El proxy de la máquina bloqueó Google Fonts. Los builds de base y de verificación usaron las mismas familias variables, Manrope y DM Sans, a través de Fontsource local. El proxy también bloqueó la descarga de los binarios fijados por Playwright.

## Evidencias

Capturas de los cuatro pasos en Chromium con movimiento reducido para comparar la tipografía en reposo.

| Ancho | Antes | Después |
|---:|---|---|
| 320 px | [Captura](evidence/nds-portfolio-typography-fix-01/antes-320.jpg) | [Captura](evidence/nds-portfolio-typography-fix-01/despues-320.jpg) |
| 1024 px | [Captura](evidence/nds-portfolio-typography-fix-01/antes-1024.jpg) | [Captura](evidence/nds-portfolio-typography-fix-01/despues-1024.jpg) |
| 1280 px | [Captura](evidence/nds-portfolio-typography-fix-01/antes-1280.jpg) | [Captura](evidence/nds-portfolio-typography-fix-01/despues-1280.jpg) |
| 1440 px | [Captura](evidence/nds-portfolio-typography-fix-01/antes-1440.jpg) | [Captura](evidence/nds-portfolio-typography-fix-01/despues-1440.jpg) |

## Dictamen

**GO para revisión en PR Draft.** La matriz geométrica, la revelación y la variante de movimiento reducido pasaron en los motores probados. La revisión del diff confirmó que los cambios de aplicación se limitan a la metodología. La ejecución remota con los binarios fijados por Playwright queda como validación del PR.
