# NEXO-ASSISTANT-V1-R1 · Refinamiento visual premium

Este trabajo está en la misma rama `feat/nds-nexo-assistant-v1` y en el mismo PR #32, que sigue en **borrador**. No se fusiona ni se despliega sin la autorización del propietario.

**Estado (2026-12-11):** el propietario aprobó visualmente R1 tras revisar la Preview de Vercel. No hay más cambios visuales. Después solo se tocaron pruebas, CI y documentación, más un ajuste invisible del momento de carga de la escena que el propietario aprobó (§8).

- Primera iteración: `docs/NEXO-ASSISTANT-V1-REPORT.md`.
- Evidencias de esta iteración: `docs/evidence/nexo-assistant-v1-r1/`.
  - Comparativas antes/después: `*-before-after.jpg` (robot ampliado en reposo y activo, recortes 2×, móvil 375, panel 375, escritorio 1440).
  - Robot ampliado: `robot-large-closed.jpg`, `robot-large-open.jpg`, `robot-zoom-*.png`.
  - Home y panel abierto en los 7 tamaños: `home-*.jpg`, `panel-*.jpg`, `servicios-panel-1440.jpg`.
  - Póster final: `poster-final.jpg`.

## 1. Resumen

| Requisito | Resultado |
| --- | --- |
| Tamaño y presencia | 160 px en escritorio (antes 120), 136 px en tablet y 96 px en móvil. La cámara encuadra más ajustado, con menos margen transparente, sin cambiar las proporciones. |
| Materiales e iluminación | El visor es negro navy profundo, ya no gris. Carcasa blanca cerámica con barniz nítido, articulaciones oscuras, neumáticos negros y nada de naranja. Tone mapping neutro. |
| Logotipo oficial | La pantalla interior muestra el logotipo oficial de Nexo Digital Studio (`public/images/nexo-wordmark.webp`). Se conserva la animación: primero aparece el símbolo y después el nombre se escribe tras el borde de escaneo. |
| Colisiones en móvil | Posición adaptativa: el robot sube, se compacta o se acopla al borde. Nunca tapa CTA, botones ni campos. Barrido de 7 páginas × 7 tamaños × todo el scroll sin colisiones (§5). |
| Panel | Navy opaco, jerarquía más clara, icono oficial de WhatsApp, zonas seguras del dispositivo. No ocupa toda la pantalla. |
| Rendimiento | 24 fps en reposo, ≈⅓ del trabajo de GPU de V1. Desaparecen las tareas largas al hacer scroll, al pasar el cursor y al abrir: el panel aparece en ≈20 ms (V1: ≈0,7 s). LCP y CLS sin cambios. |
| Licencia | Companion Robot es MIT (ficha oficial de 21st.dev). El aviso completo está en `THIRD_PARTY_NOTICES.md` (§9). |
| Respaldos | Póster estático regenerado con el acabado final. Los móviles de gama baja también reciben el póster. |

## 2. Tamaño y encuadre

### Caja (proporción 4:5)

| Dispositivo | Tamaño |
| --- | --- |
| Escritorio (≥ 1024 px) | 160 × 200 px |
| Tablet (≥ 768 px) | 136 × 170 px |
| Móvil | 96 × 120 px |

### Encuadre

- Hay dos props nuevas en el componente: `zoom` y `offsetY`. Nexo usa `1.1` y `0.32`.
- El robot llena mejor la caja y conserva espacio para levantar el visor.
- Queda centrado en vertical, así el visor levantado no se recorta.

### Posición

- Sigue abajo a la derecha, fuera de `<main>` y del hero.
- Para el posicionamiento adaptativo (§5), el ratón premium y las imágenes del hero cuentan como «imagen a no tapar». Así el robot evita colocarse encima de ellos.

## 3. Materiales, iluminación y tone mapping

### Diagnóstico

El material del visor ya recibía `#070C17`. El gris tenía dos causas:

- **Reflejo del panel superior.** El vidrio original (`clearcoat: 1`, `clearcoatRoughness: 0.04`) reflejaba en todo el visor el gran panel de luz superior del estudio (Lightformer de 12 × 4 a intensidad 2,4). Se notaba sobre todo al levantar e inclinar el visor hacia ese panel.
- **Tone mapping ACES.** Además, agrisaba y amarilleaba los blancos.

### Correcciones (no solo el valor hexadecimal)

| Elemento | V1 | R1 |
| --- | --- | --- |
| Vidrio del visor | clearcoat 1; rugosidad del barniz 0,04; entorno 0,35 | clearcoat 0,45; rugosidad del barniz 0,06; rugosidad 0,22; `specularIntensity` 0,35; entorno 0,12 |
| Carcasa | rugosidad 0,25; clearcoat 0,6 | rugosidad 0,36; clearcoat 0,9 (nítido, 0,1); entorno 1,15: cerámica esmaltada |
| Torso | mate, sheen 0,3 | mate con barniz ligero (0,25); entorno 1,15 |
| Articulaciones (`#121F33`) | metalness 0,9 | metalness 0,75, rugosidad 0,38: oscuras, sin parecer cromo negro |
| Neumáticos | `#121F33` | `#090C12`, casi negro |
| Estudio de luz | panel superior de 12 × 4 | caja de luz de 7 × 1,4 (una banda de brillo, no un cielo), relleno frío desde abajo y anillo de acento cian |
| Luces | ambiente 0,25 | hemisférica 0,7; principal 1,6; contraluz frío |
| Tone mapping | ACES (por defecto en R3F) | `NeutralToneMapping`, exposición 1,18 |

- Los ojos (`#357DF4`) y los acentos (`#77CFFF`) siguen siendo emisivos y sin tone mapping, así que se ven con claridad.
- La luz puntual del torso bajó de 0,6 a 0,3 para que no deje una mancha azul.
- **Evidencia:** `robot-closed-large-before-after.jpg`, `robot-open-large-before-after.jpg`, `zoom-closed-before-after.jpg` y `zoom-open-before-after.jpg`.

## 4. Logotipo oficial en la pantalla

### Recurso

- Hay dos props nuevas en el componente: `screenLogo` y `screenLogoSplit`.
- Nexo usa `/images/nexo-wordmark.webp`, el recurso corporativo que ya utiliza `NexoWordmark`, con un corte de 0,28.

### Dibujo

- El logotipo se dibuja en el canvas de la pantalla con composición `lighter`.
- El fondo negro del recurso desaparece y solo queda la luz: se ve el degradado real del símbolo y el nombre en blanco.

### Animación conservada

1. Al abrirse el visor, el símbolo aparece y se asienta (de 106 % a 100 %).
2. El nombre (NEXO + DIGITAL STUDIO) se escribe de izquierda a derecha tras el borde de escaneo.
3. Se mantienen las líneas de barrido y el bucle.

### Respaldo y prueba

- Si la imagen aún no ha cargado, se muestra el texto anterior. El símbolo genérico de robot desapareció.
- La prueba comprueba que, con el robot activo, aparecen en pantalla píxeles cian y magenta del símbolo, y que no hay naranja en ninguna parte del robot.

## 5. Posicionamiento adaptativo (sin colisiones)

Nuevo hook: `src/components/assistant/use-collision-dodge.ts`. Nunca toca el layout de la página. Solo aplica transformaciones al asistente.

### Posiciones, por orden de preferencia

1. Tamaño completo en reposo.
2. Tamaño completo, elevado lo justo.
3. Compacto (×0,65–0,7, con `scale`).
4. Compacto y elevado.
5. **Acoplado:** compacto y asomando la mitad por el borde derecho. Sigue visible y pulsable. El foco de teclado o abrir el panel lo traen entero.

### Reglas

- **Nunca se tapan, ni en el borde** (margen de 6 px): botones, CTA, campos, selects, pestañas y enlaces pequeños.
- **Bloques grandes que se pulsan enteros** (una tarjeta, una diapositiva del carrusel, una fila de lista o una pregunta frecuente: un enlace, botón o `summary` de al menos 60 × 160 px):
  - el robot puede rozar su borde en menos del 5 % de su área;
  - en una fila a todo el ancho, hasta el 12 %, en su extremo derecho vacío;
  - su centro y su contenido siguen pulsables.
- **Texto e imágenes** (incluido el ratón premium) se tapan solo si no hay otro hueco. En ese caso se elige el sitio que tapa menos texto.
- **Si no hay ningún hueco libre,** se elige el sitio que esconde la menor fracción de cada elemento. Tapar casi entero un botón de flecha pequeño pesa como lo que es: casi todo el botón.

### Coste

- **Lectura de la página:** cada comprobación lee una sola vez la columna del robot.
  - De los elementos interactivos toma sus rectángulos, con una prueba de impacto por elemento. Así se ignoran los menús cerrados y lo que está bajo una capa superpuesta.
  - Del texto toma las cajas de cada línea.
  - Después prueba las posiciones solo con aritmética.
- **Frecuencia:** durante el scroll se comprueba como mucho cada 120 ms, y una vez más, a fondo, cuando la página se detiene. También tras transiciones, animaciones y cambios del DOM.
- **Estabilidad:** conserva su sitio mientras siga libre, así no salta entre posiciones.
- **Sin desplazamientos de diseño:** el tamaño compacto es un `scale`, y la elevación y el acople son un `translate`. La prueba mide 0 de CLS atribuible al asistente.

### Barrido

7 páginas (`/`, `/servicios`, `/portafolio`, `/contacto`, `/nosotros`, `/soluciones`, `/blog`) × 7 tamaños (375, 390, 430, 768, 1024, 1440, 1920) × todo el scroll, en pasos del 45 % de la altura de la ventana.

**Resultado: 734 posiciones comprobadas y 0 colisiones.**

| Estado del robot | Posiciones |
| --- | --- |
| Completo, en reposo | 383 |
| Completo, elevado | 140 |
| Compacto | 109 |
| Compacto, elevado | 41 |
| Acoplado | 49 |
| Acoplado, elevado | 12 |

En el primer barrido apareció una única colisión, en tablet: el robot tapaba la flecha «Referencia siguiente» del carrusel. La causa era que el criterio de «menos malo» medía el área tapada en píxeles y no qué fracción de cada elemento quedaba oculta. Ya está corregido.

### Elementos verificados

- formularios (contacto y reseñas);
- carrusel e índice del portafolio;
- navegación;
- menú móvil: queda por encima del robot (z-index 150 > 35);
- CTA de contacto;
- reseñas;
- modales 3D del portafolio, que también quedan encima del robot.

### Casos particulares

- **Home a 375 px.** Los CTA del hero ocupan todo el ancho y el párrafo de encima llega al margen, así que no hay un hueco que libre a la vez los CTA y el texto. El robot se acopla por encima de los CTA, asomando la mitad:
  - los CTA quedan completamente pulsables (centro y esquinas, probado);
  - el texto sigue legible.
- **Con el panel abierto.** El robot conserva su sitio y se muestra entero. Es un estado temporal y deliberado: un clic fuera o Escape lo cierran.

## 6. Panel

- **Fondo:** navy prácticamente opaco `#0B1322`, con un brillo azul tenue en la esquina. El texto de la página ya no se ve detrás (antes era 97 % opaco).
- **Jerarquía:** título en Manrope 24/800, texto de 15 px en `#C3CFDF`.
- **Bordes:** discretos, `rgb(119 207 255 / 0.14)` en el marco y separadores de fila más suaves.
- **Espaciado:** 24/22/18.
- **CTA:** «Hablar por WhatsApp» lleva el **icono oficial de WhatsApp** (trazado de Simple Icons, CC0, en `whatsapp-glyph.tsx`), en blanco sobre `#2164E8`, con contraste AA.
- **Pantallas pequeñas:**
  - ancho `min(352px, 100vw − 24px − zonas seguras)`;
  - la altura máxima descuenta el robot, su elevación y la zona segura superior;
  - en móviles bajos (≤ 700 px de alto) se compacta el espaciado y se oculta la nota;
  - mide menos del 90 % del alto de la pantalla (probado);
  - usa `overscroll-behavior: contain`.
- **Funcionamiento sin cambios:** mismo contenido, opciones y mensajes. Se cierra con ✕, Escape o un clic fuera, y el foco vuelve al robot.

## 7. Rendimiento

### Carga

Se conservan la carga diferida y el póster:

- El JS inicial sube +3 KB transferidos (el hook de posicionamiento).
- El póster pesa 7,6 KB.
- three.js y la escena (≈276 KB gzip) se siguen descargando con la primera interacción, y la escena se monta en un momento de calma.

### Bucle adaptativo

- Nueva prop `idleFps` en el componente; Nexo usa 24.
- Sin actividad, renderiza a 24 fps y conserva el parpadeo, el balanceo, el saludo y la respiración.
- Con actividad (mover el puntero, hover, un cambio de props o el movimiento del visor), vuelve a la tasa completa durante 1,5–2,5 s.
- Como en el original, se detiene por completo fuera de pantalla o con la pestaña oculta.

### Móviles limitados

- Una pantalla táctil con ≤ 2 GB de memoria o ≤ 2 núcleos recibe el póster, sin WebGL.
- El contexto WebGL de prueba ahora se libera al instante.

### El panel no espera a WebGL

- Al hacer clic se abre primero el panel.
- Si la escena aún no estaba montada, se crea 320 ms después.
- El foco de teclado la monta al momento, porque es una acción deliberada.

### Tareas largas eliminadas (también existían en V1)

- **Recompilación de la escena.** Cada cambio de props reconstruía el entorno: el hover, la apertura, el movimiento del asistente e incluso el «ready» de la escena. Al re-renderizar `<Environment>`, todos los materiales se recompilaban, con una tarea larga de ≈0,66–0,70 s.
  - **Corrección:** estudio memoizado (`Studio`), objetos `gl` y cámara estables, escena memoizada y callbacks estables.
- **Búsqueda de hueco.** Muestrear con `elementsFromPoint` costaba ≈0,65 s en páginas largas. Se reescribió como cálculo geométrico.

### Mediciones

Build de producción local con Chromium headless sin GPU (swiftshader), 3 ejecuciones. El trabajo de GPU se mide en llamadas `clear()` por segundo.

| Métrica | V1 (`cf2363b`) | R1 |
| --- | --- | --- |
| LCP Home 390 px (ms) | 292 / 172 / 184 | 184 / 204 / 208 |
| LCP Home 1440 px (ms) | 184 / 224 / 200 | 180 / 208 / 228 |
| CLS Home (390 y 1440) | 0 | 0 |
| JS inicial Home 390 px (transferido) | 258 KB, 16 archivos | 261 KB, 16 archivos |
| JS inicial Home 1440 px (transferido) | 266 KB, 18 archivos | 269 KB, 18 archivos |
| GPU en reposo (`clear`/s) | 360 | 120 (−67 %) |
| GPU con actividad del puntero (`clear`/s) | 420 | 210 |
| Tareas largas en scroll con la escena lista (390 px) | 0 | 0 |
| Tarea larga tras «ready» (390 px) | ≈660 ms | ninguna |
| Tareas largas al entrar el cursor, salir y hacer clic (1440 px) | 3 × ≈660 ms | ninguna |
| Tiempo hasta ver el panel tras el clic (1440 px) | 684 ms | 20 ms |

- El LCP se mantiene dentro del ruido entre ejecuciones. El elemento LCP sigue siendo el hero, no el robot.
- Solo queda una tarea larga: la creación única de la escena (≈1 s en una CPU sin GPU). Ocurre en un momento de calma o cuando la persona se dirige al robot, nunca durante el scroll.

## 8. QA

### Pruebas del asistente

Spec `tests/e2e/nexo-assistant.spec.ts`. Se ejecuta en 7 tamaños más movimiento reducido, y en Firefox y WebKit mediante el workflow «Portfolio cross-browser».

**Nuevas en R1:**

- **Sin colisiones:** ningún elemento interactivo bajo el robot al recorrer `/`, `/servicios`, `/portafolio` y `/contacto` con todo su scroll.
- **CTA del hero:** completamente pulsables, en el centro y en las 4 esquinas.
- **Robot acoplado:** siempre visible al menos la mitad; el foco lo trae entero.
- **Robot cerrado y activo:**
  - el visor es navy oscuro (luminancia mediana < 40, azul ≥ rojo);
  - al activarse aparece el logotipo oficial (cian y magenta del símbolo) y no hay naranja.
- **Respuesta del panel:** en menos de 1,5 s, aunque la escena se esté creando (20 ms en local).
- **Panel en móvil:** opaco, dentro de la pantalla, por debajo del 90 % de su alto y con el icono oficial de WhatsApp.
- **Sin WebGL** (forzado): póster estático y panel funcional, con cierre por Escape.
- **Home:** 0 de CLS atribuible al asistente.
- **Navegación Home → Portafolio:** un solo asistente, cerrado y sin colisiones.

**Se mantienen de V1:**

- enlaces de WhatsApp con sus mensajes exactos;
- cierre con ✕, Escape y clic fuera;
- teclado y axe en ambos estados;
- movimiento reducido;
- ausencia en `/admin`.

### Resultados locales (Chromium)

| Comprobación | Resultado |
| --- | --- |
| Pruebas del asistente | 94 correctas y 2 omitidas por diseño. La prueba del visor mide el robot en reposo, y en móvil está apartado. |
| Suite completa | 584 correctas, 31 omitidas, 3 fallos. Uno estaba en el barrido de colisiones (un acordeón de preguntas frecuentes a 390 px) y ya está corregido: su re-ejecución da 131/131 junto con el portafolio. Los otros dos no tienen que ver con el asistente: el vídeo v4-1 necesita ffmpeg y también falla en `main`, y el anclaje del portafolio a 375 px es intermitente, ya documentado en V1, y pasó en la re-ejecución. |
| Lint, typecheck y build | OK (0 errores; build limpio desde cero) |
| Firefox y WebKit (CI «Portfolio cross-browser») | En verde en `d117938`. No se pueden descargar en este entorno, así que se validan en CI. |
| Chromium en CI («Website QA») | El trabajo tenía un límite de 15 min y la suite, con las 96 pruebas nuevas del asistente, lo superaba: se cancelaba en 609/618 sin ningún fallo. El límite sube a 25 min (`9b7306b`). El resultado del último commit queda en la descripción del PR #32. |

### Correcciones tras la primera pasada en CI

- **WebKit móvil y tablet:** `page.mouse.wheel` no existe en WebKit móvil y hacía fallar 3 pruebas en esos dos proyectos. Ahora la primera interacción es un scroll de la página, que el asistente también escucha (`b6da95f`). No cambia el componente.
- **Laboratorio de la Home en WebKit móvil y tablet (ajuste aprobado por el propietario):** la prueba del trazo fallaba de forma intermitente solo desde que existe el asistente, porque crear la escena 3D (una tarea larga) frenaba la animación. Ahora, tras la pausa de 1,8 s, el asistente también espera a que terminen las animaciones finitas de la página (un trazo, un revelado), comprobándolo cada 250 ms y como máximo 6 s. Los bucles infinitos no cuentan. Pasar el cursor, enfocar o abrir el robot sigue creando la escena al momento. No cambia nada visible.
- **Barrido de colisiones en WebKit tablet:** la prueba leía las colisiones justo al hacer scroll, a mitad del movimiento del robot (re-chequeo más transición de 0,35 s). Ahora espera hasta 2 s a que quede libre (`d117938`). No cambia el componente.

## 9. Procedencia, licencia y atribución

### Componente

- **Origen:** «Companion Robot» de @clevision (MotionUI Kit), publicado en 21st.dev: https://21st.dev/@clevision/components/companion-robot
  - id de registro 51032;
  - instalación: `npx shadcn add https://21st.dev/r/clevision/companion-robot`.
- **Atribución:** se mantiene en la cabecera de `src/components/shadcn/companion-robot.tsx`, con la lista de todos los cambios.
- **Licencia:** **MIT**, confirmada en la ficha oficial de 21st.dev (consultada el 2026-12-11; el propietario la confirmó en la misma fecha). La API del registro no la declara, pero la ficha sí.
- **Avisos conservados:** el texto completo de la licencia MIT, con el autor (Clevision, MotionUI Kit), está en [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md). La cabecera del componente remite a ese aviso y mantiene la atribución y la lista de cambios. La ficha no da año ni titular de copyright, así que el aviso nombra al autor que figura en ella.

### Otros recursos

- **Icono de WhatsApp:** trazado de Simple Icons (CC0 1.0). La marca WhatsApp pertenece a Meta; se usa solo para identificar el canal, en el CTA de WhatsApp.
- **Logotipo de Nexo:** el recurso corporativo existente (`public/images/nexo-wordmark.webp`), sin modificar.

## 10. Riesgos y notas

- **Roce de bloques grandes.** Las tarjetas y las filas a todo el ancho pueden quedar rozadas en su borde vacío (< 5 % / 12 %). Si prefieres contacto cero también con esos bloques, la alternativa es un acople más pequeño.
- **Home a 375 px.** Hasta que la persona hace scroll, el robot aparece acoplado (asomando la mitad) junto a los CTA del hero. Es su posición alternativa temporal.
- **Coste de crear la escena.** En equipos sin GPU sigue costando ≈1 s, pero solo ocurre en un momento de calma. Los móviles limitados reciben el póster.
- **Aviso `THREE.Clock`.** Aparece en la consola y viene de R3F 9.8. Es inofensivo.
