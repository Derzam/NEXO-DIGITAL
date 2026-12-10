# NEXO-V6-P1-R1 · Integración del ratón premium

**Rama:** `feat/nds-v6-beyond-the-click` · **PR:** Draft #26 · **Fecha:** 2026-12-10 · **Base:** P1 (`7ba98b4`, informe `docs/NEXO-V6-P1-PROTOTYPE-REPORT.md`)

R1 sustituye el ratón provisional de P1 por el recurso premium entregado por el propietario. La lógica de movimiento K0–K4 no cambia: solo se adaptan el encuadre y las dimensiones al nuevo formato horizontal. La Home, las APIs, auth, Supabase y las dependencias no se tocan.

## 1. Recurso

| | P1 (provisional) | R1 (premium) |
| --- | --- | --- |
| Archivo | `nexo-mouse-provisional.webp` (retirado de `public/`) | `public/images/v6/nexo-v6-mouse-premium.webp` |
| Formato | 440×686, vertical | **1000×576, horizontal** (relación 0,576) |
| Peso | 28,9 KB | **48,4 KB** (49 528 B); presupuesto ≤ 60 KB ✅ |
| Transparencia | alfa con sombra horneada | alfa limpio, márgenes de ~38 px, sin sombra |
| Origen | dibujo vectorial original (fuente en `docs/assets/v6/`) | entregado por el propietario; se usa **sin modificar** (md5 `b62f6d63…4d54e`) |

- **Vista de referencia.** El archivo `nexo-v6-mouse-preview-paper.jpg` se usó para comparar el resultado sobre papel y no se publica. Como esa vista no tiene sombra, la página tampoco la añade (ver §3).
- **Instrucciones técnicas.** Solo llegaron dos archivos: el WebP y la vista de referencia. Las «instrucciones técnicas» del paquete no estaban incluidas, así que R1 sigue el mensaje del PR y los criterios ya validados en P1.

## 2. Qué cambió en el código

| Archivo | Cambio |
| --- | --- |
| `src/components/v6/v6-motion.tsx` | Usa el recurso nuevo con su tamaño natural (1000×576). Los tamaños de cada parada se calculan ahora desde el **recuadro girado** del recurso (`boxW` y `boxH`), en lugar de los factores fijos de la versión vertical. |
| `src/app/v6/page.tsx` | El `preload` de escritorio apunta al recurso nuevo. |
| `src/components/v6/v6.module.css` | Solo comentarios; ver §3 sobre la sombra probada y descartada. |
| `public/images/v6/` | Se añade `nexo-v6-mouse-premium.webp` y se elimina el provisional. |

**Encuadre del recurso horizontal**

| Parada | Antes (vertical) | Ahora (horizontal) |
| --- | --- | --- |
| K0 escritorio | ancho ≤ 56 % del escenario | el recuadro girado −14° ocupa hasta el 92 % del ancho y el 80 % del alto del escenario, con un máximo de 600 px |
| Canal derecho | 60 % del canal | el recuadro girado 18° cabe en el canal menos 16 px, con un máximo de 280 px |
| Móvil | — | el recuadro girado 12° cabe en el 62 % del ancho y el 90 % del alto del escenario reservado, alineado a la derecha con 30 px de margen; máximo 320 px |
| Límite bajo la nav | — | usa la altura real del recuadro girado |

**Sin cambios.** Siguen igual las paradas K0–K4 (posiciones de scroll, x/y, rotaciones −14°, 6°, −5°, 9°, 18° y opacidades), la interpolación `easeInOutCubic`, el recorrido corto de móvil (visible al inicio y desvanecido al bajar), la reversibilidad, el `ResizeObserver`, la ausencia de ratón sin JS y con movimiento reducido, y el uso exclusivo de `transform` y `opacity` en rAF.

## 3. Sombra: probada y descartada

Se probó una sombra de contacto por CSS (`filter: drop-shadow`), porque el recurso nuevo no la trae. Se retiró por tres motivos:
- **Amplía el área que Chrome mide para el LCP.** En móvil el ratón pasó a ser el elemento LCP: 468–500 ms en local y **2,95–3,04 s con red lenta**, por encima del presupuesto.
- **Encarece el scroll en escritorio.** El p95 de frame subió a 22 ms.
- **La vista de referencia no tiene sombra.**

Sin el filtro, el LCP móvil vuelve a ser el párrafo del hero (1,15 s con red lenta) y el p95 vuelve a 16,8 ms.

## 4. Capturas antes y después

Están en `docs/evidence/nexo-v6-p1-r1/`. Cada `before-after-*` muestra P1 a la izquierda y R1 a la derecha.

- **Las 7 resoluciones:**
  - `before-after-hero-375x667.webp`
  - `before-after-hero-390x844.webp`
  - `before-after-hero-430x932.webp`
  - `before-after-hero-768x1024.webp`
  - `before-after-hero-1024x768.webp`
  - `before-after-hero-1440x900.webp`
  - `before-after-hero-1920x1080.webp`
- **Recorrido a 1440:** `before-after-mouse-1440-scroll-{0,350,700,1400}.webp`.
- **Reversibilidad:** `reversibility-back-at-0.webp`.
- **Vista general R1:** `compare-v6-1440.webp`.

**Ancho del recuadro del ratón en K0**

| Tamaño | P1 | R1 |
| --- | --- | --- |
| 375×667 | 116 px | 208 px |
| 390×844 | 147 px | 217 px |
| 430×932 | 147 px | 242 px |
| 768×1024 | 217 px | 351 px |
| 1024×768 | 344 px | 430 px |
| 1440×900 | 368 px | 590 px |
| 1920×1080 | 431 px | 666 px |

## 5. Recorrido y reversibilidad (1440×900)

Valores de `docs/evidence/nexo-v6-p1-r1/mouse-path.json`. El centro **x** coincide con P1 en todas las muestras, y el centro **y** coincide desde scrollY 300. Entre 100 y 200 la y difiere (P1: 308 y 282; R1: 281 y 237) porque el límite que mantiene el ratón por debajo de la nav se calcula con la altura del recuadro girado de cada recurso. La lógica es la misma; solo cambia el tamaño.

| scrollY | 0 | 100 | 200 | 300 | 400 | 700 | 1000 | 1400 | 1800 | 2200 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| centro x | 1048 | 1056 | 1110 | 1225 | 1275 | 1282 | 1282 | 1282 | 1282 | 1282 |
| centro y | 378 | 281 | 237 | 291 | 349 | 384 | 468 | 441 | 396 | 270 |
| recuadro | 590 | 578 | 493 | 324 | 273 | 261 | 264 | 245 | 250 | 228 |
| opacidad | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | **0** |

- **Recorrido.** **234 px** en horizontal en los primeros 700 px de scroll, frente al mínimo de 100 px.
- **Desvanecimiento.** Desaparece antes de la sección Material (K4, `visibility: hidden`).
- **Reversibilidad.** Al ir al final y volver a 0, el `transform` es idéntico: `translate3d(782.4px, 225px, 0px) rotate(-14deg) scale(1)`.
- **Móvil 390.** Visible al inicio (opacidad 1 a 0 y 150 px de scroll) y desvanecido a 450 px, antes de llegar a la nav.

## 6. Pruebas

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` · `npm run typecheck` · `npm run build` | OK |
| `nexo-v6-prototype.spec.ts` en los 4 proyectos Chromium | **40 pasan**, 4 omitidos por diseño (como en P1) |
| Las 7 resoluciones: sin desbordes ni solapamientos del ratón con nav, H1, CTA, h2, franja o Lab, muestreando cada 50 px | ✅ |
| Reversibilidad, recálculo al cambiar el tamaño, sin JS, movimiento reducido, teclado, axe WCAG 2.1 AA | ✅ |
| Integridad: Home, portafolio, servicios y admin (`home-proposal`, `home-refinement`, `site`, `mobile-375`, `v5b-portfolio`) | **164 pasan**, 13 omitidos, 0 fallos |
| Firefox y WebKit (flujo «Portfolio cross-browser», que se dispara al cambiar `src/components/v6/**`) | se informa en el PR |

Las pruebas no necesitaron cambios: no dependen de la proporción del recurso.

## 7. Rendimiento

| Métrica | P1 | R1 | Presupuesto |
| --- | --- | --- | --- |
| LCP local en escritorio | 148–220 ms (IMG) | 160–176 ms (IMG) | ≤ 2,5 s ✅ |
| LCP local en móvil con CPU ×4 | 180–224 ms (P) | 176–224 ms (P) | ✅ |
| LCP en escritorio con red de 1,6 Mbps y 150 ms | 2,40 s | **2,48 s** | ✅ (margen de 20 ms) |
| LCP en móvil con CPU ×4 y la misma red | 1,20–1,32 s | **1,14–1,15 s** | ✅ |
| CLS | 0 (≤ 0,0043 con red lenta) | 0 (≤ 0,0043 con red lenta) | ≤ 0,05 ✅ |
| JS nuevo (gzip) | 5,5 KB | 5,5 KB | ≤ 8 KB ✅ |
| Imagen del ratón | 28,9 KB | 48,4 KB | ≤ 60 KB ✅ |
| Tareas largas durante el scroll | 0 | 0 | ✅ |
| p95 de frame en escritorio y móvil | 16,8 / 17,8 ms | 16,8 / 17,5 ms | — |

## 8. Riesgos y notas

- **LCP de escritorio con red lenta.** Está a 2,48 s. En escritorio el elemento LCP es el ratón, que aparece tras la hidratación. Si en la Preview supera 2,5 s, la mejora propuesta es renderizar en el servidor una imagen de K0 que se intercambie por la fija al hidratar. Eso es un cambio de arquitectura y queda para una tarea aparte.
- **Brillos azules del recurso.** Los acentos azules del producto son más luminosos que #2C4A8F. Pertenecen a la fotografía del producto y no a la interfaz, y no hay magenta ni colores RGB. Se mantienen tal como se entregaron.
- **Origen del recurso.** Lo aporta el propietario como autorizado; no se verificó su origen desde aquí.

## 9. Veredicto

**GO condicionado:**
1. Que CI (Website QA y Firefox/WebKit) pase en el nuevo commit.
2. Que Alex confirme en dispositivos reales el encuadre horizontal y el recorrido corto en móvil.

No se fusiona el PR, no se toca la Home y no hay despliegue manual a producción.
