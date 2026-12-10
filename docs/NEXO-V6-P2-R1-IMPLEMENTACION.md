# NEXO-V6-P2-R1 · Implementación de la dirección A en la Home

Rama `feat/nds-v6-p2-home-integration` (PR #27, borrador). Alex eligió la propuesta A (cinematográfica) el 2026-12-10. Esta entrega la lleva del hero de exploración a toda la Home (`/`) y a su referencia `/v6`. No se fusiona ni se despliega nada.

## 1. Qué cambió

| Zona | Antes (P2, papelería) | Ahora (dirección A, identidad del portafolio) |
| --- | --- | --- |
| Fondo y color | Papel `#EFE9DD`, tinta `#141C2B` | `#070c17` / `#0d1524`, texto `#f0f5ff` / `#c3cfdf`, azul `#357df4`, cian `#77cfff` |
| Tipografía | Newsreader + Courier Prime (fuentes propias de la ruta) | Manrope (display) y DM Sans (texto), las fuentes globales del sitio |
| Navegación | «Nexo.» en texto, 58 px | Logotipo oficial `NexoWordmark`, 64 px, píldora «Cotizar proyecto» |
| Hero | Texto a la izquierda, ratón a la derecha, NEXO al pie | NEXO monumental detrás, ratón premium en la escena, contorno cian de NEXO por delante del ratón, H1 «Todo comienza con un clic.» en primer plano |
| Botones | Rectángulos de tinta | Píldora con disco (InkButton del portafolio); relleno `#2164e8` por contraste AA |
| Servicios, material, soluciones, proceso | Filas con filete | Filas numeradas con etiqueta cian y flecha en disco |
| Laboratorio | Lámina de papel | Ventana en superficie `#0d1524`, rejilla tenue, trazo cian y variantes en píldora |
| Medidas | Lista con filetes | Tarjeta en superficie, valores en cian |
| Reseñas | Piel editorial propia | El mismo `ReviewForm` con `darkReviewFormSkin`, la piel que ya usan las páginas interiores |
| FAQ | Filas con filete | `details` en tarjeta con borde `#273a54`, signo cian y foco visible |
| Cierre y pie | NEXO en tinta | NEXO en contorno cian recortado por la base; pie con el logotipo oficial |
| Transiciones | Cortes de color | Fondo continuo, focos radiales que cambian de posición y filetes `#273a54` |

Una medida de la tabla «Medidas de esta página» dejó de ser cierta: «Radio de borde: 0 px». La sustituye otra comprobable: «Familias tipográficas en esta página: 2».

Se retiraron las rutas de exploración `/v6/r1-a` y `/v6/r1-b`, su código (`src/components/v6/r1/`) y la piel editorial del formulario (`review-form-skin.ts`), que ya no tiene uso. Las capturas de la exploración siguen en `docs/evidence/nexo-v6-p2-r1/` como registro.

## 2. Ratón y recorrido K0–K4

- El ratón sigue siendo el mismo `<img>` servido en el HTML, colocado en K0 antes de hidratar por el script en línea (`k0.ts`).
- La escena (`[data-v6-stage]`) tiene ahora las proporciones del ratón girado (−14° en escritorio, −12° por debajo de 1024 px). `k0Pose` lo hace llenar la escena y lo centra en su foco.
- Contraste sin filtros sobre la imagen: tipografía clara detrás, foco radial azul y sombra de suelo, todos gradientes.
- El contorno cian de NEXO (`[data-v6-outline]`) está en una capa por encima del ratón (z-index 31 frente a 30), recortada a la esquina donde descansa. Da la profundidad de A.
- Escritorio: el recorrido K1–K4 por el margen derecho no cambia. La franja de datos del hero termina ahora en la misma calle de contenido que las secciones, porque antes invadía el margen por el que pasa el ratón (lo detectó la prueba de zonas de exclusión a 1024×768).
- Móvil: la escena cuelga de NEXO, justo bajo la navegación. El ratón se desplaza, gira y se desvanece en los primeros ~70 px de desplazamiento, antes de tocar la navegación. Las claves del recorrido móvil se mantienen estrictamente crecientes; con la escena tan arriba, dos coincidían y la división 0/0 dejaba una transformación inválida.
- La reversibilidad, el movimiento reducido (sin ratón) y la versión sin JavaScript (sin ratón y sin escena) no cambian.

## 3. Rendimiento

Red lenta (150 ms, 1,6 Mbps), caché desactivada, 5 muestras, mediana:

| Medida | P2 papelería | Dirección A |
| --- | --- | --- |
| LCP 1440 | 2248 ms | **1540 ms** |
| LCP 1920 | 2252 ms | **1656 ms** |
| LCP 1024 | 2232 ms | **1528 ms** |
| LCP 390, CPU ×4 | 1144 ms (texto) | 1608 ms (el ratón) |
| CLS | ≤ 0,004 | ≤ 0,0001 |
| Transferencia 1440 | 498 KB | 442 KB |

- **Escritorio, unos 0,7 s más rápido:** la ruta ya no descarga Newsreader ni Courier Prime.
- **Móvil:** el elemento LCP ahora es el ratón, que entra en el primer viewport. Antes era un texto. Para que no espere a la red con prioridad baja, la precarga del ratón se amplió a todos los anchos; se sigue omitiendo con movimiento reducido. Así el LCP móvil bajó de 2304 a 1608 ms, dentro del umbral «bueno» de 2,5 s.

## 4. Verificación

- `typecheck`, `lint` y `build`: OK.
- Suite e2e local en Chromium, 4 proyectos: 420 pasan y 24 se omiten. La prueba de vídeo de v4-1 falla solo en local porque falta ffmpeg.
- axe WCAG 2.1 AA: 0 incidencias. Lo cubren las pruebas de la Home, del prototipo y de FAQ.
- Capturas en `docs/evidence/nexo-v6-p2-r1/home-a/`:
  - el hero en los 7 tamaños de la matriz;
  - la página completa a 1440 y 390;
  - un estado de recorrido a 700 px.
- Firefox y WebKit: los valida el workflow «Portfolio cross-browser» del PR.

## 5. Pruebas adaptadas (sin ocultar fallos)

- `nexo-v6-prototype`:
  - El énfasis del H1 es ahora «con un clic.».
  - `theme-color` pasa a `#070c17`.
  - El foco del logotipo se comprueba por su `aria-label`, porque el logotipo es una imagen.
  - La prueba del recorte de NEXO describe la composición A:
    - empieza en el margen izquierdo;
    - queda por encima del H1;
    - el marco del hero la recorta;
    - el contorno queda por encima del ratón y recortado con `inset`.
- `home-proposal` (FAQ): axe espera a que no haya ninguna animación en curso en la sección. Un título que queda por encima del viewport puede seguir con opacidad 0, que axe trata como no visible.

## 6. Pendiente

- Revisión de Alex. El PR #27 sigue en borrador y no se fusiona ni se despliega sin su aprobación expresa.
