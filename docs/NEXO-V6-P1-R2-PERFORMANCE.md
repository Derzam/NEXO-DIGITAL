# NEXO-V6-P1-R2 · LCP de escritorio del ratón premium

**Rama:** `feat/nds-v6-beyond-the-click` · **PR:** Draft #26 · **Fecha:** 2026-12-10 · **Base:** R1 (`03aba8f`, informe `docs/NEXO-V6-P1-R1-REPORT.md`)

R2 adelanta la primera pintura del ratón premium sin cambiar nada visible: el ratón llega en el HTML del servidor y se coloca en K0 antes de que React hidrate. El LCP mediano de escritorio con red lenta baja de **2,52 s a 2,22 s** (−0,30 s) en 1440×900, con el mismo resultado en 1920 y 1024. Las capturas de R1 y R2 son **idénticas píxel a píxel** en los 13 estados comparados.

No cambian la Home, el ratón (`nexo-v6-mouse-premium.webp`, md5 `b62f6d63…4d54e`), el Digital Lab, la tipografía, la paleta, los espaciados ni las dependencias.

Evidencia: `docs/evidence/nexo-v6-p1-r2/`.

---

## 1. Diagnóstico original

**Método**
- Build de producción (`next build --webpack` y `next start`), Chromium 1.64 vía Playwright.
- Red emulada por CDP: 1,6 Mbps de bajada, 750 kbps de subida y 150 ms de latencia.
- Caché desactivada y 5 muestras por configuración.
- Vercel Analytics bloqueado, para no medir un tercero.
- Script de medición: PerformanceObserver (LCP, CLS, longtask), Resource Timing y un muestreo por rAF del `<img>` del ratón.

**Resultados de R1** (`diag-before.json`, mediana [mín–máx], σ)

| Config | TTFB | FCP | LCP | Elemento LCP | CLS máx |
| --- | --- | --- | --- | --- | --- |
| 1440×900 | 153 ms | 1148 ms | **2516 ms** [2496–2536], σ 14 | IMG del ratón | 0,0043 |
| 1920×1080 | 152 ms | 1224 ms | **2492 ms** [2484–2508], σ 8 | IMG del ratón | 0 |
| 1024×768 | 153 ms | 1224 ms | **2500 ms** [2484–2520], σ 12 | IMG del ratón | 0,0058 |
| 390×844, CPU ×4 | 153 ms | 1228 ms | **1228 ms** [1188–1316], σ 51 | párrafo del hero | 0 |

**Cronología del ratón en 1440 (medianas)**

| Momento | ms |
| --- | --- |
| Petición del WebP (por el `preload` de escritorio) | 165 |
| Descarga completa | 2181 |
| Hidratación, que es cuando React inserta el `<img>` en el DOM | 2488 |
| Primer frame visible | 2509 |
| Fin de todos los scripts | 3344 |

**Recursos de /v6 (bytes transferidos)**

| Recurso | Peso |
| --- | --- |
| Fuentes | 134 KB, 6 archivos precargados |
| CSS | 30 KB |
| JS | 250 KB |
| Ratón | 49,8 KB, una sola descarga |
| Datos | 10–16 KB |
| Total | ≈ 483 KB |

**Tareas largas durante la hidratación**
- Escritorio: ninguna (una de 52 ms en 1 de 5 muestras de 1440).
- Móvil con CPU ×4: dos por carga, una de parseo/estilo (~70–100 ms) hacia 1,1 s y la de hidratación (130–185 ms) hacia 2,2 s. Total mediano 234 ms.

**Desglose del LCP de escritorio (1440)**

| Tramo | Coste |
| --- | --- |
| Red hasta el primer byte | 0,15 s |
| Descubrimiento del recurso | ≈ 0, porque el `preload` lo pide a los 165 ms |
| Descarga del WebP, compartiendo ancho de banda con fuentes, CSS y JS | ≈ 2,0 s |
| **Espera a la hidratación con el WebP ya descargado** | **≈ 0,31 s** |
| Render tras la inserción | ≈ 20 ms |

## 2. Causa

El `<img>` del ratón solo existía en el cliente: el componente devolvía `null` en el servidor y lo creaba al hidratar. El navegador ya tenía la imagen a los 2,18 s, pero no podía pintarla hasta que React terminara de hidratar a los 2,49 s. Esos **0,31 s de espera** separaban a R1 de un LCP limitado solo por la red.

## 3. Técnicas probadas

| Técnica | Resultado | Decisión |
| --- | --- | --- |
| **`<img>` en el HTML del servidor + script de arranque en línea que lo coloca en K0 antes de hidratar** | LCP 1440: 2516 → 2220 ms. El `<img>` existe a los ~1,1 s y se pinta en cuanto termina la descarga. | **Adoptada** |
| `fetchPriority="high"` en el `<img>`, además del `preload` | Sin mejora en escritorio, donde el `preload` ya es de prioridad alta. En móvil el WebP compite con el JS (la hidratación pasa de 2463 a 2784 ms). | Descartada |
| `fetchPriority="low"` en el `<img>` | Escritorio igual: el `preload` de prioridad alta sigue mandando y hay una sola descarga. En móvil la hidratación se retrasa algo menos (2652 ms). | **Adoptada** |
| Mostrar el ratón solo cuando las fuentes han cargado (`document.fonts.ready`) | Evita un salto ocasional de 2 px en 768 px cuando la fuente llegaba después del ratón (1 de cada ~20 cargas en red rápida). Con red lenta las fuentes llegan a ~1,2 s y el ratón a ~2,2 s, así que no cuesta LCP. | **Adoptada** |
| Reescribir la hoja solo cuando cambia la regla y no volver a ocultar el ratón una vez visible | En WebKit (CI, primer push `9e9bb30`) el ratón aparecía en K0, pero la página no llegaba a hidratar (ni el controlador ni el Lab arrancaban). La causa más probable es un bucle: el script escuchaba `loading`/`loadingerror` de `document.fonts` y reescribía la hoja en cada evento, alternando oculto y visible, y cada reescritura provoca un reestilo en el que se vuelven a comprobar las fuentes de respaldo `local()` que fallan (por ejemplo «Courier Prime Fallback», que en Linux no tiene Arial). WebKit no se puede ejecutar en este entorno, así que la hipótesis se reprodujo en Chromium simulando esos eventos y la corrección se valida en CI (§9). Ahora se escucha solo `loadingdone`, agrupado por rAF, y la hoja se reescribe 2 veces por carga, frente a 5 antes en Chromium y 87 en la simulación. | **Adoptada** |
| Deslizamiento de 320 ms si hubo scroll antes de hidratar | Antes, si el visitante hacía scroll en esa ventana, el ratón saltaba hasta 309 px al hidratar. Ahora se desliza en ~20 frames (≤ 59 px por frame). | **Adoptada** |
| Clase en `<html>` o atributo en el `<img>` desde el script | Provocaría una diferencia de hidratación entre el HTML del servidor y el del cliente. | Descartada en diseño |
| Segunda imagen estática que se intercambia al hidratar | Prohibido por el brief: duplicaría el recurso y ocultaría la transición. | No se intentó |
| `decoding="sync"` | El WebP de 49 KB se decodifica en < 5 ms; con `async` no se observó ningún frame parcial en la tira de cuadros. | Se mantiene `async` |

**Tamaños intrínsecos.** `width="1000" height="576"` ya estaban en R1 y se mantienen. Como el ratón es `position: fixed`, no participa en el CLS.

**Coste de la primera medición.** `k0Pose()` lee 3–4 `getBoundingClientRect` una vez por evento (inicio, fuentes, resize y scroll previo a la hidratación). No produjo ninguna tarea larga en escritorio.

## 4. Cambios

| Archivo | Cambio |
| --- | --- |
| `src/components/v6/k0.ts` (nuevo) | `k0Pose()` calcula la pose K0. **El controlador y el script de arranque usan la misma función**: el script se genera con `k0Pose.toString()`, así que K0 no puede divergir. `productBootScript()` es el script de arranque (1,9 KB, 0,9 KB gzip, en línea). |
| `src/components/v6/v6-motion.tsx` | Siempre renderiza `<picture><source media="(prefers-reduced-motion: reduce)" srcSet="GIF 1×1"><img …></picture>` (ver detalle abajo). |
| `src/app/v6/page.tsx` | Inserta el script de arranque justo después del hero. El `<noscript>` también oculta el ratón. El `preload` de escritorio no cambia. |
| `tests/e2e/nexo-v6-prototype.spec.ts` | Prueba nueva de traspaso y ajuste de dos pruebas existentes (ver §9). |

**Detalle de `v6-motion.tsx`**
- El `<img>` lleva `fetchPriority="low"`, `decoding="async"`, `aria-hidden` y `alt=""`, y tiene el mismo `className` que en R1.
- `plan()` toma K0 de `k0Pose()`. La primera vez que el controlador pinta, libera la hoja de arranque.

**Cómo funciona el script de arranque**
1. No hace nada si hay movimiento reducido o si el navegador no soporta hojas construibles. En ese caso el controlador muestra el ratón al hidratar, como en R1.
2. Crea una hoja de estilos construible (`document.adoptedStyleSheets`) con la pose K0: ancho, alto y `transform`, incluido el límite bajo la nav en escritorio. **No toca el DOM**, por lo que React hidrata exactamente el HTML del servidor.
3. Recalcula al terminar de cargar las fuentes, al redimensionar y al hacer scroll, y deja el ratón oculto hasta que `document.fonts.ready` se resuelve. Solo reescribe la hoja cuando la regla cambia y, una vez visible, no vuelve a ocultarlo.
4. Al hidratar, el controlador aplica sus estilos en línea con la misma pose y elimina la hoja (`window.__v6K0.done = true`). Si el visitante ya hizo scroll, desliza el ratón 320 ms hasta su posición.

## 5. Web Vitals

Mismo método que en §1, con 5 muestras por configuración (`diag-final.json`).

| Config | Métrica | R1 | R2 | Δ |
| --- | --- | --- | --- | --- |
| **1440×900** | LCP mediano [mín–máx], σ | 2516 [2496–2536], σ 14 | **2216 [2204–2236], σ 11** | **−300 ms** |
| | Ratón visible | 2509 | 2193 | −316 |
| | `<img>` en el DOM | 2488 | 1103 | −1385 |
| | Hidratación | 2488 | 2473 | = |
| | FCP | 1148 | 1216 | +68 (dentro de la variación de R1, σ 53) |
| | CLS máx | 0,0043 | 0 | ✅ |
| | Tareas largas | 0 (52 ms en 1/5) | 0 | ✅ |
| **1920×1080** | LCP | 2492 [2484–2508] | **2216 [2200–2220]** | **−276 ms** |
| | CLS máx | 0 | 0,0029 | ✅ |
| **1024×768** | LCP | 2500 [2484–2520] | **2204 [2164–2212]** | **−296 ms** |
| | CLS máx | 0,0058 | 0,0083 | ✅ (≤ 0,05; el ratón es `fixed` y no cuenta) |
| **390×844, CPU ×4** | LCP (párrafo del hero) | 1228 [1188–1316] | **1160 [1132–1180]** | = |
| | Ratón visible | 2935 | **2538** | −397 |
| | Hidratación | 2463 | 2677 | **+214** |
| | Tareas largas, total mediano | 234 | 241 | = (mismo patrón; ver §10) |

**Descargas y bytes**
- Una sola descarga del WebP en todas las configuraciones.
- Un único `<img>` del ratón en todo momento.
- JS de cliente: +0,3 KB.
- HTML: +0,9 KB gzip por el script en línea.

**Respecto al objetivo de 2,20 s.** La mediana queda en 2,20–2,22 s: 1024 lo cumple y 1440 y 1920 quedan 16 ms por encima. La mejora de −0,28 a −0,30 s es consistente en las tres configuraciones de escritorio (σ ≤ 17 ms).

El LCP ya solo depende de lo que tarda en descargarse el WebP (≈ 2,18 s), que comparte los 1,6 Mbps con 134 KB de fuentes y 250 KB de JS. Las alternativas para bajar más están en §10 y requieren aprobación.

## 6. Evidencia de hidratación

Archivos: `handover.json` (red normal), `handover-slow.json` (red lenta) y `early-scroll.json`.

| Tamaño | Pose K0 sin hidratar (x, y, ancho) | Δ tras hidratar | Salto máx por frame | Frames ocultos tras aparecer | `<img>` | Hoja liberada |
| --- | --- | --- | --- | --- | --- | --- |
| 375×667 | 117,3 · 536,3 · 207,7 | 0 px | 0 | 0 | 1 | ✅ |
| 390×844 | 123,0 · 566,7 · 216,9 | 0 px | 0 | 0 | 1 | ✅ |
| 430×932 | 138,2 · 535,0 · 241,8 | 0 px | 0 | 0 | 1 | ✅ |
| 768×1024 | 352,9 · 456,8 · 351,3 | 0 px | 0 | 0 | 1 | ✅ |
| 1024×768 | 530,7 · 197,9 · 429,6 | 0 px | 0 | 0 | 1 | ✅ |
| 1440×900 | 753,2 · 165,2 · 590,2 | 0 px | 0 | 0 | 1 | ✅ |
| 1920×1080 | 1075,1 · 195,2 · 665,8 | 0 px | 0 | 0 | 1 | ✅ |

**Cómo se midió**
- **Pose sin hidratar:** se bloquean los chunks de JS para que solo actúe el script de arranque.
- **Saltos y frames ocultos:** se muestrea cada frame rAF desde la primera pintura durante 3–6 s.

**Resultados**
- Con red lenta (1,6 Mbps y CPU ×4 en móvil), las 7 filas dan el mismo resultado.
- En escritorio el ratón aparece a ~2,19 s y la hidratación llega a ~2,47 s, sin ningún cambio de pose entre ambas.
- **Sin errores** de consola ni de React, incluidos los de hidratación. El único error de consola es el de Vercel Analytics, que bloquea la propia medición.

**Tira de cuadros con red lenta** (screencast de CDP; `filmstrip-mouse-first-frame.json`)
- El ratón pasa de ausente a completo en un solo cuadro: no hay estados intermedios, decodificación parcial ni parpadeo.
- Primer cuadro con el ratón: **2534 → 2234 ms** en 1440 y **2916 → 2538 ms** en 390 con CPU ×4.

**Scroll antes de hidratar** (chunks retenidos 1,5 s y scroll a los 0,7 s)
- 1440 con 300 px de scroll: el ratón se desliza de K0 a su pose de scroll en ~20 frames, en lugar del salto de 309 px que habría sin el deslizamiento.
- 1440 con 120 px y 390 con 150 px: el ajuste es de 4–5 px.

## 7. Capturas antes y después

En `docs/evidence/nexo-v6-p1-r2/`, R1 (`03aba8f`, compilado aparte) a la izquierda y R2 a la derecha.

**Comparación píxel a píxel** (`pixel-diff.json`): **0 píxeles distintos en los 13 estados.**

| Estado | Escritorio 1440×900 | Móvil 390×844 |
| --- | --- | --- |
| K0, al cargar | `before-after-d1440-scroll-0.webp` | `before-after-m390-scroll-0.webp` |
| Ratón durante el scroll | `…-d1440-scroll-350.webp`, `…-d1440-scroll-700.webp` (más la captura en 1400 del JSON) | `…-m390-scroll-150.webp` |
| Fade en móvil | — | `…-m390-scroll-300.webp` (opacidad 0,986) y `…-m390-scroll-450.webp` (oculto) |
| Wordmark de cierre y botones | `…-d1440-close-wordmark-buttons.webp` (y los CTA del hero en el JSON) | `…-m390-close-wordmark-buttons.webp` |
| De vuelta arriba | `…-d1440-back-at-0.webp` | `…-m390-back-at-0.webp` |

**Primera pintura del hero con red lenta.** `filmstrip-desktop-1440-slow-before-vs-after.webp` y `filmstrip-mobile-390-cpu4-slow-before-vs-after.webp` comparan R1 y R2 en los mismos instantes. A 2,3 s, R2 ya muestra el ratón y R1 todavía no.

**Geometría.** `states-before.json` y `states-after.json` son idénticos: misma x, y, ancho y opacidad en cada parada.

## 8. Resultados en los 7 tamaños

| Comprobación | 375 | 390 | 430 | 768 | 1024 | 1440 | 1920 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| K0 idéntico a R1 y al controlador (Δ 0 px) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Sin parpadeo, salto ni duplicado al hidratar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Sin solapamientos ni desborde horizontal (prueba «responsive en 7 tamaños», cada 50 px) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ratón fijo en el escenario con fade (móvil) / recorrido K0–K4 (≥1024) | fade | fade | fade | fade | K0–K4 | K0–K4 | K0–K4 |

**Recorrido (1440).** **234 px** en horizontal en los primeros 700 px de scroll: el centro x pasa de 1048 a 1282, igual que en R1.

**Reversibilidad.** Al volver a 0, la pose es idéntica a la inicial en escritorio y en móvil (ver `states-after.json`).

**Movimiento reducido**
- El `<source>` sirve un GIF de 1×1 en lugar del WebP, así que **el WebP no se descarga**.
- El `<img>` queda con `display: none`.

**Sin JavaScript**
- El `<noscript>` oculta el ratón y libera el escenario móvil.
- Contenido, Lab y CTA siguen legibles.

**Navegación entre rutas**
- Al salir de /v6 hacia /servicios no queda ningún ratón ni hoja adoptada.
- Al volver con «atrás», el ratón está en K0.
- Al entrar a /v6 por navegación de cliente (sin el script en línea), el controlador lo coloca en K0 (753 · 165 · 590).

**Sin cambios.** Digital Lab, wordmark, FAQ, reseñas y CTA están cubiertos por las pruebas de estructura, Lab, axe e integridad y por la comparación de píxeles.

## 9. Website QA, Firefox y WebKit

**Local (Chromium, build de producción)**

| Comprobación | Resultado |
| --- | --- |
| `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` | OK |
| `nexo-v6-prototype.spec.ts`, 4 proyectos Chromium | **43 pasan**, 5 omitidas por diseño (la prueba nueva se omite con movimiento reducido) |
| Suite completa `test:e2e` | **365 pasan**, 23 omitidas, **1 falla**: «record a short real-motion browser demonstration» (v4-1, Home), porque necesita `ffmpeg` y este entorno no lo tiene. Falla igual en `main` local y pasa en CI. |

La suite completa se ejecutó antes de la corrección para WebKit. Esa corrección solo afecta al script de arranque, y después de aplicarla se volvieron a ejecutar `nexo-v6-prototype.spec.ts` (43 pasan), el traspaso en los 7 tamaños, la medición y la comparación de píxeles.

**CI (GitHub Actions)**

| Commit | Website QA | Firefox | WebKit |
| --- | --- | --- | --- |
| `9e9bb30` (primer push de R2) | ✅ | ✅ | ❌ 13 fallos en /v6: el controlador y el Lab no arrancaban (ver §3, reescritura de la hoja) |
| `2f6ae80` (corrección del script de arranque) | ✅ 366 pasan, 23 omitidas | ✅ 49 pasan | ✅ 72 pasan, 1 intermitente (ver abajo) |

- **Despliegue de Preview de Vercel:** correcto en `2f6ae80`. Desde este entorno no se puede abrir la URL de la Preview, así que la revisión visual en ella queda para Alex.
- **Resultado en WebKit:** el controlador, el Lab, el traspaso, el recorrido K0–K4 y axe pasan en escritorio, tableta y móvil. Eso confirma la causa descrita en §3.
- **Prueba intermitente en WebKit (escritorio).** En «responsive en 7 tamaños», la aserción del wordmark recortado por el hero falló en el primer intento y pasó en el reintento: en 1920×1080 el borde inferior de las letras era 1080 = borde del hero.
  - Lo más probable es que se midiera durante la animación de entrada de las letras (`v6Rise`, 1,1 s más los retrasos), que no depende del ratón.
  - En R1 no se observó.
  - Si se repite, la prueba puede esperar a que terminen las animaciones de esas letras antes de medir. Así sería determinista sin relajar la aserción.

**Cambios en pruebas** (ninguno relaja una comprobación)
- **Nueva, «R2: ratón servido en el HTML…».** Exige:
  - un solo `data-v6-product` en el HTML del servidor;
  - ratón visible sin hidratar;
  - pose K0 con ≤ 1 px de diferencia antes y después de hidratar;
  - desde que aparece, ningún frame oculto ni salto > 1 px;
  - un `<img>` y una sola petición del WebP;
  - la hoja de arranque liberada.
- **«movimiento reducido»:** pasaba de «0 `<img>`» a «1 `<img>` oculto con `display: none`, `currentSrc` en GIF y ninguna petición del WebP». Es más estricta: además de que no se vea, comprueba que no se descarga.
- **«sin JavaScript»:** pasaba de «0 `<img>`» a «1 `<img>` oculto con `display: none`». El ratón sigue sin verse.

## 10. Riesgos y limitaciones

- **Objetivo de 2,20 s no alcanzado del todo.** La mediana queda entre 2,21 y 2,23 s. El LCP ahora depende solo del ancho de banda. Para ganar más hace falta una de estas alternativas, **que requieren aprobación** porque salen del alcance de R2:
  - **(a) Dejar de precargar DM Sans y Manrope en /v6.** Pesan 61 KB. En /v6 Manrope no se usa y DM Sans solo la usa el enlace «Saltar al contenido» del layout global, que está fuera de pantalla hasta recibir el foco. Liberarían ≈ 0,3 s de ancho de banda a 1,6 Mbps (estimación, sin medir). Hoy se declaran en `src/app/layout.tsx`, que es el layout raíz compartido por todo el sitio. Habría que moverlas a un layout de grupo de rutas o condicionarlas, y eso toca la Home.
  - **(b) Una variante más ligera del ratón** (AVIF, o un WebP a 1200 px de ancho visible con otra calidad) mediante `srcset`. Implica modificar o derivar el recurso premium, cosa que el brief prohíbe.
- **Hidratación en móvil +214 ms con red lenta.** El WebP ahora se descubre en el HTML y comparte los 1,6 Mbps con el JS. El LCP móvil no empeora (sigue siendo el párrafo, 1,16 s) y el ratón aparece 0,4 s antes. La tarea de hidratación tiene el mismo tamaño que en R1 (unos 130–190 ms) y no hay tareas largas nuevas: el total mediano es 241 frente a 234 ms. Si se prefiere priorizar la hidratación en móvil, se puede servir el WebP solo desde ≥1024 px y mantener en móvil la carga de R1.
- **Sin JavaScript se descarga el WebP** (49,5 KB) aunque esté oculto, porque el navegador descarga los `<img>` aunque tengan `display: none`. Con movimiento reducido no se descarga.
- **Medición local por HTTP/1.1.** La Preview de Vercel usa HTTP/2 y CDN, así que las cifras absolutas serán distintas. Se recomienda confirmar con PageSpeed Insights o con WebPageTest sobre la Preview: desde este entorno no se puede acceder a la Preview.
- **Navegadores sin hojas construibles** (anteriores a Safari 16.4). El ratón aparece al hidratar, como en R1, sin regresión.

## 11. Veredicto

**GO condicionado:**
1. ~~Que CI (Website QA y Firefox/WebKit) pase en el commit de R2.~~ Cumplido en `2f6ae80`, con una prueba intermitente en WebKit ajena al ratón (§9).
2. Que Alex revise la Preview en dispositivos reales: K0 y el traspaso deberían ser imperceptibles.
3. Que Alex acepte 2,20–2,22 s como mejora suficiente, o apruebe una de las alternativas de §10 para bajar de 2,20 s.

El PR sigue en Draft. No se fusiona, no se toca la Home, no hay despliegue manual y no se inicia la Fase 2.
