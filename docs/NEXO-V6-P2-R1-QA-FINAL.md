# NEXO-V6-P2-R1 · Ajuste final de QA responsive

PR #27, en borrador. La dirección A está aprobada y no se cambió el diseño general. Esta entrega contiene solo dos correcciones y sus evidencias. Las evidencias están en `docs/evidence/nexo-v6-p2-r1/qa-final/`.

## 1. CTA del hero en 375 × 667

**Problema.** En 375×667, «Cotizar proyecto» terminaba en 691 px y «Explorar servicios» en 755 px, con un viewport de 667 px.

**Corrección.** Solo geometría del hero, en una regla para teléfonos bajos (`max-width: 1023px` y `max-height: 760px`). La composición, los colores, el logotipo, el ratón y los textos no cambian. Se ajustó:
- un aire superior menor;
- NEXO al 36vw (antes 41vw);
- la escena del ratón al 60vw;
- espacios verticales más cortos y el texto a 15 px;
- botones de 48 px, por encima de los 44 px mínimos táctiles.

Teléfonos de 390×844 o más altos no se ven afectados.

| Viewport | Cotizar proyecto (top–bottom) | Explorar servicios (top–bottom) |
| --- | --- | --- |
| 375×667, antes | 637–691 ❌ | 701–755 ❌ |
| 375×667, ahora | 550–598 ✅ | 608–656 ✅ |
| 390×844 | 649–703 ✅ | 713–767 ✅ |
| 430×932 | 684–738 ✅ | 748–802 ✅ |

Cabe también en 360×640 (hasta 646 px). La prueba de los 7 tamaños comprueba ahora los límites verticales de ambos CTA (`top ≥ 0`, `bottom ≤ alto del viewport`), además de los horizontales.

## 2. Desvanecimiento móvil del ratón

**Cómo se verificó.** Con toques reales emulados: eventos `touchStart`/`touchMove`/`touchEnd` del protocolo de Chromium, a unos 250 px/s, en 375, 390 y 430 px, `isMobile` y `hasTouch`. Se registró la opacidad y la posición del ratón en cada fotograma, al bajar y al volver arriba. No hay dispositivo físico en este entorno. La comprobación en un teléfono real queda para tu revisión en la vista previa de Vercel.

**Problema demostrado.** La trayectoria era correcta: nunca pasa por debajo de la navegación y vuelve exacta al estado inicial. La opacidad, en cambio, seguía la curva suavizada entre claves dentro de una ventana de unos 35 px. Por eso entre 49 y 53 px de scroll caía de 0,76 a 0,29: un 47 % en un solo fotograma de toque, un salto visible.

**Corrección.** Por debajo de 1024 px la opacidad es lineal en toda la ventana: de 0 hasta que la escena alcanza la navegación. La trayectoria no cambia; posiciones, giro y tamaño mantienen sus claves. En escritorio no hay ningún cambio.

| Viewport | Cambio máximo de opacidad por 4 px | Monótono | Invisible desde | Borde superior mínimo visible (nav = 64 px) |
| --- | --- | --- | --- | --- |
| 375×667 | 0,066 | sí | ~61 px | 93 px |
| 390×844 | 0,057 | sí | ~73 px | 98 px |
| 430×932 | 0,053 | sí | ~77 px | 101 px |

Las hojas de contacto `fade-movil-375x667.jpg` y `fade-movil-390x844.jpg` muestran el estado a 0, 20, 40, 60 y 80 px. Los datos completos están en `fade-movil-tactil.json`. La prueba del recorrido comprueba ahora en móvil y tableta:
- que la opacidad baja de forma monótona;
- que nunca baja más de 0,1 por cada 4 px;
- que el ratón no pasa por debajo de la navegación.

## 3. Trazo del Digital Lab

El trazo se dibuja la primera vez que el Laboratorio entra en pantalla (IntersectionObserver al 35 %) y se redibuja al cambiar de variante. Una prueba nueva lo verifica en los 4 proyectos con movimiento:
- fuera de pantalla queda preparado y sin dibujar, con el desplazamiento igual a la longitud total;
- al entrar, a los 0,5 s está a medio dibujar;
- a los 2,5 s está completo.

Con movimiento reducido aparece completo, como ya cubría la prueba existente.

## 4. Revalidación

- `typecheck`, `lint` y `build`: OK.
- e2e en Chromium, 4 proyectos: 424 pasan y 25 se omiten. La prueba de vídeo de v4-1 falla solo en local, porque falta ffmpeg.
- **7 resoluciones** (375, 390, 430, 768, 1024, 1440, 1920): en todas, sin desbordes, H1 y CTA dentro del primer viewport y ratón fuera de las zonas protegidas. Capturas `hero-*.jpg`.
- **K0–K4:** el recorrido, la reversibilidad y el recálculo al cambiar el tamaño pasan.
- **Rendimiento** (red lenta, 5 muestras, mediana):

| Medida | 1440 | 1920 | 1024 | 390 (CPU ×4) |
| --- | --- | --- | --- | --- |
| LCP | 1548 ms | 1660 ms | 1632 ms | 1632 ms |
| CLS | 0,0001 | 0 | 0 | 0 |

  En 375×667 el CLS también es 0. Datos en `metrics-qa-final.json`.
- **Accesibilidad:** axe WCAG 2.1 AA sin incidencias.
- **Navegadores:** Firefox y WebKit se validan en el workflow del PR.

## 5. Archivos tocados

- `src/components/v6/v6.module.css`: regla para teléfonos bajos.
- `src/components/v6/v6-motion.tsx`: opacidad lineal por debajo de 1024 px.
- `tests/e2e/nexo-v6-prototype.spec.ts`: límites verticales de los CTA, suavidad del desvanecimiento móvil y trazo del Lab al entrar en pantalla.
