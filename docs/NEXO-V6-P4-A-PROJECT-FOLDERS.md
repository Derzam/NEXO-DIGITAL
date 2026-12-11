# NEXO-V6-P4-A — Interactive Project Folders

Fase: NEXO-V6-P4-A · Rama: `feat/nds-v6-p4-project-folders` · Base: `main` en `7678fa0` (PR #30, #31 y #32 fusionados).

Alcance: solo el bloque «Proyectos destacados» de la Home (`/`, y su referencia `/v6`, que comparte composición). «Soluciones por sector», que vive en la misma `<section id="portafolio">`, no cambia.

## 1. Procedencia y licencia

| Campo | Valor |
| --- | --- |
| Componente | «Glassmorphism Folder Cards» (`glass-folder-cards.tsx`) |
| Autor | Kedhareswer Naidu (@kedhareswer) |
| Origen | https://21st.dev/@kedhareswer/components/glass-folder-cards (registro shadcn id 37625) |
| Licencia | **MIT**, según la ficha oficial en 21st.dev, consultada el 2026-12-11 |
| Dependencias npm | Ninguna (solo React) |

La licencia se verificó para este componente; no se dedujo de la del Companion Robot. El código que adjuntó el propietario coincide con el del registro. El aviso completo está en `THIRD_PARTY_NOTICES.md`.

## 2. Arquitectura

```
src/components/shadcn/
  glass-folder-cards.tsx         componente adaptado (una sola implementación)
  glass-folder-cards.module.css  estilos del componente, en un único módulo
src/components/v6/
  project-folders.tsx            sección cliente: estado de apertura, rejilla, bandeja táctil
  project-folders.module.css     composición y escala responsive
  v6-sections.tsx                V6Material: datos de las carpetas (servidor) y titular
```

- `components.json` declara `@/components/shadcn` como ruta de UI, así que el componente va ahí y no en `components/ui`.
- No se instaló nada: ni Three.js, ni Framer Motion, ni GSAP. No se tocaron Tailwind, shadcn ni TypeScript.
- Las carpetas se construyen en el servidor a partir de `src/components/portfolio/projects.ts`. La pertenencia sale del campo `filter` de cada referencia, y solo se fija el nombre de cada carpeta y qué proyecto va delante. El catálogo no se duplica.
- El estado de apertura está en la sección (`openId`): el componente es controlado, así que solo hay una carpeta abierta.

## 3. Composición visual

- Se conservan el kicker «04 Proyectos destacados», el titular «Transformamos ideas en *soluciones digitales.*», la introducción y el CTA «Ver el portafolio completo →».
- Se eliminan las filas de texto con divisorias y flechas.
- Cabecera: el titular a la izquierda, y la introducción y el CTA a la derecha (≥ 1024 px), sin columna vacía bajo el titular.
- Carpetas:
  - ≥ 1440 px: cuatro en fila.
  - 768–1439 px: 2 × 2.
  - < 768 px: una columna.
- Desde 1024 px el bloque usa también el margen derecho que la Home reserva al ratón viajero, que ya se ha desvanecido antes de esta sección. Así hay el mismo margen a ambos lados.
- Materiales (paleta Nexo):
  - Panel posterior: degradado navy (`#172a46 → #0d1524`) con un reflejo azul `#357df4`, en una posición distinta en cada carpeta.
  - Cubierta: cristal ahumado (`backdrop-filter: blur(22px)`) con un tinte navy translúcido.
  - Borde: iluminado de cian `#c9ecff/#77cfff` a azul.
  - Control: azul corporativo `#2164e8`.
  - Tipografía: Manrope (títulos) y DM Sans (texto).
- Los iconos no son el elemento principal: las protagonistas son las capturas reales.

## 4. Adaptación de las animaciones originales

| Original | En Nexo |
| --- | --- |
| Ensamblado al entrar (panel, archivos, cubierta) | Igual y escalonado 140 ms por carpeta, una sola vez. Solo se oculta si hay JavaScript, se permite movimiento y la carpeta está fuera de la vista; sin JS nunca se oculta. |
| Hover: inclinación, cubierta parcial, archivos que suben | Igual. El seguimiento del puntero solo con puntero fino. |
| Clic: cubierta hacia delante, archivos en abanico | Igual. Con menos hojas, cada una sube más: ORVENTI y el estudio conceptual se ven casi enteros. |
| Reflejos ligados al puntero | Igual, en cian y con baja opacidad. |
| `+` añadir, menú `···`, renombrar, compartir, papelera | Eliminados. Un único control (chevron) abre y cierra; toda la cubierta es el botón. |
| Generador procedural (Canvas, presets, caché, cola rAF) | Eliminado. Panel con CSS y hojas con capturas. |
| `<style>` por instancia | Un módulo CSS. |
| Anchura fija en px | Escala `--gf-k` por tramos de CSS, sin JS: el tamaño no cambia al hidratar. |

Cierre: con el mismo control, con Escape (el foco vuelve al control) o pulsando fuera. Pulsar otra carpeta la abre y cierra la anterior.

## 5. Catálogo

| Carpeta | Contador | Proyectos (el primero va delante) |
| --- | --- | --- |
| 01 Desarrollo web | 3 proyectos | Centro Psicológico Dharma · Sweets by Kate · LlevaKí Sitio web |
| 02 Aplicaciones móviles | 4 proyectos | LlevaKí App Delivery · LlevaKí Rider · LlevaKí Negocios · Mouly Inventarios |
| 03 Sistemas empresariales | 1 proyecto | ORVENTI |
| 04 Estudio conceptual | 1 referencia | Estudio conceptual |

- Los contadores se calculan con la longitud real de cada carpeta.
- Cada hoja enlaza a `/portafolio#proyecto-<id>`, con los identificadores públicos de siempre.
- Cada hoja lleva una etiqueta («Proyecto real», «Entorno demo» o «Concepto») y, para lectores de pantalla, la naturaleza completa de la referencia (por ejemplo «Referencia tecnológica · entorno Demo»).

## 6. Tratamiento de imágenes

- Se reutilizan los WebP autorizados de `public/images/projects/` a través de `next/image`, con tamaños ajustados. No hay imágenes nuevas, ni de stock, ni originales con datos privados.
- Web y ORVENTI: la captura llena la hoja con `object-fit: cover` anclado arriba, de modo que se ve la cabecera reconocible del sitio.
- Apps: la captura vertical entera dentro de un marco de smartphone (sin recorte ni estiramiento). En el abanico asoma la parte superior del teléfono, y en la bandeja táctil se ve completa.
- Estudio conceptual: la misma visual `PortfolioPreview` que usa `/portafolio`. No hay interfaz nueva inventada.
- Las imágenes cargan en diferido.

## 7. Responsive y móvil

- En móvil y tablet (< 1024 px) la carpeta abierta mantiene la animación de apertura y despliega debajo una bandeja táctil: un carrusel horizontal con `scroll-snap`, capturas completas de 220 px de alto, nombre, categoría, etiqueta y «Ver la ficha →».
- El scroll vertical no se bloquea, y no hay scroll horizontal en la página.
- En la bandeja se desactivó el anclaje de scroll, para que la página no salte al cerrarla.
- Hueco reservado: 128 unidades sobre cada carpeta en escritorio y 48 en táctil, donde el abanico sube menos porque la bandeja ya muestra las capturas.
- QA: sin desbordamiento horizontal en 375, 390, 430, 768, 1024, 1440 y 1920, ni con las carpetas abiertas.

## 8. Accesibilidad

- El control de cada carpeta es un `<button>` con `aria-expanded`, `aria-controls` (hojas y bandeja) y el nombre «Abrir la carpeta Desarrollo web, 3 proyectos» (o «Cerrar…»).
- Enter y Space abren; Escape cierra y devuelve el foco.
- Las hojas y las bandejas cerradas llevan `inert`, también durante la transición de cierre, así que no reciben foco. Al abrir, Tab entra en los proyectos en el orden de la lista: el DOM sigue a la lista y solo la profundidad visual se invierte.
- Foco visible:
  - En la cubierta (recortada por `clip-path`), el borde se ilumina y engrosa, el título se subraya y el control recibe un anillo cian.
  - En las hojas, un contorno cian.
- Con movimiento reducido no hay transiciones, inclinación ni ensamblado.
- Sin `backdrop-filter`, el cristal se vuelve casi opaco para mantener el contraste.
- Sin JavaScript, las carpetas se muestran abiertas (`<noscript><style>`, el patrón que ya usa V6) y los nueve enlaces son visibles y pulsables.
- Axe WCAG 2.1 AA: 0 violaciones con las carpetas cerradas y con cada una abierta (375, 390, 768 y 1440).

## 9. Rendimiento

Medición de laboratorio (`next start` local, Chromium; móvil con CPU ×4). Son tres cargas por caso, sin red simulada: no equivalen a datos de usuarios reales.

| Métrica | Antes | Después |
| --- | --- | --- |
| LCP escritorio 1440 (mediana) | 180 ms | 184 ms |
| LCP móvil 390 (mediana; carreras) | 348 ms (296–548) | 420 ms (416–424) |
| CLS (máx. recorriendo la página) | 0 | 0 |
| JS inicial (transferido) escritorio / móvil | 271,1 / 262,7 KB | 274,4 / 266,0 KB (+3,3 KB) |
| HTML y CSS iniciales («other») escritorio | 155,7 KB | 163,6 KB (+7,9 KB) |
| Imágenes iniciales | 77 KB | 77 KB (sin cambio) |
| Imágenes tras recorrer la página (diferidas) escritorio / móvil | 77 / 77 KB | 175 / 144 KB |
| Tarea larga máxima | ~0,9–1,1 s | ~0,9–1,1 s |

- La tarea larga máxima es la creación de la escena del robot, que ya existía y no cambia.
- No hay tareas largas de generación de texturas: el generador se eliminó.
- La diferencia de LCP móvil está dentro de la variación de la base, y el elemento LCP sigue siendo el hero, no las carpetas.
- No hay dependencias nuevas.
- Las animaciones son transiciones CSS de `transform` y `opacity` sobre capas compuestas. El seguimiento del puntero escribe dos variables por fotograma solo mientras el cursor está encima.

## 10. Compatibilidad con NEXO Assistant

No se modificó ningún archivo de `src/components/assistant/` ni `companion-robot.tsx`.

- El robot ya vuelve a calcular su posición cuando cambia un `aria-expanded` o termina una transición. Las carpetas usan los dos, así que se aparta solo.
- La prueba «NEXO Assistant: no cubre controles, proyectos abiertos ni el CTA del portafolio» abre cada carpeta y comprueba que el robot no tapa ningún control, hoja, tarjeta ni el CTA.
- La suite del asistente, que recorre la Home completa buscando colisiones, sigue en verde.
- La escena 3D espera a que terminen las animaciones finitas (como mucho 6 s). Las de las carpetas son transiciones cortas y finitas: la prueba «las carpetas no retrasan la escena 3D del asistente» confirma que llega a `data-scene="ready"` tras la entrada y la apertura.
- Sin JavaScript, el póster estático del robot puede quedar sobre la esquina de la última carpeta visible. Es el comportamiento ya existente del respaldo sin JS, y los enlaces de esa carpeta siguen siendo pulsables.

## 11. Resultados de QA

Local (Chromium, proyectos mobile-375 con movimiento reducido, mobile-390, tablet-768 y desktop-1440):

- `npm run lint`, `npm run typecheck` y `npm run build`: OK.
- Pruebas nuevas `tests/e2e/nexo-v6-p4-folders.spec.ts`: 42 pasan y 6 se omiten a propósito (variantes de teclado, abanico o bandeja que no aplican a ese viewport).
- Suite completa: 623 pasan. Fallos locales:
  - `v4-1 … record a short real-motion browser demonstration`: necesita ffmpeg, que no está en el entorno local. Pasa en CI.
  - `v5b-p2 … cada referencia es accesible desde el índice` (mobile-375): solo `/portafolio`, que no cambió. Falló con la máquina saturada, y en aislado pasa 3/3 en esta rama y 2/2 en `main`; repetida 4 veces con su archivo completo: 36/36.
- Firefox, WebKit y la repetición ×20 del Laboratorio en WebKit móvil se ejecutan en CI («Portfolio cross-browser»), porque en este entorno no se pueden descargar esos navegadores.

CI sobre `203f3ee`, sin fallos ni pruebas intermitentes:

| Trabajo | Resultado |
| --- | --- |
| Website QA (Chromium, 4 proyectos, Axe incluido) | 629 pasan, 37 omitidas, 0 fallan |
| Portfolio cross-browser · Firefox | 177 pasan, 17 omitidas, 0 fallan |
| Portfolio cross-browser · WebKit (móvil, tablet, escritorio) | 271 pasan, 20 omitidas, 0 fallan |
| Laboratorio ×20 en WebKit móvil, sin reintentos | 40/40 (2 pruebas × 20) |

### 11.1 Corrección de compatibilidad WebKit y sincronización de pruebas

Tres fallos del CI, investigados hasta la causa. Ninguno pedía tocar el diseño ni el código de producción:

1. **WebKit tablet, «cada proyecto del abanico es seleccionable» (`carpeta-web → centro-psicologico-dharma`).** Se reproduce igual en Chromium con el viewport del iPad landscape (1080×810, 2×2). No es hit testing de WebKit, ni capas 3D, ni geometría. La prueba no desplazaba la página: tras recorrer las cuatro carpetas, el abanico abierto de la primera fila quedaba bajo la barra fija de navegación y `elementFromPoint` devolvía el menú. Ahora la hoja se centra en la vista antes de muestrear los mismos tres puntos de su franja superior. Comprueba lo mismo con la misma exigencia.
2. **Website QA (Chromium), esperas de animación caducadas (`settle`).** En el CI, el montaje de la escena 3D del asistente (PR #32, WebGL por software) produjo tareas largas de más de 3 s. Si coinciden con la sonda de 5 s, la bloquean. Se reprodujo en local con un solo núcleo, con tareas largas medidas de 3,2 a 3,4 s. Las transiciones de las carpetas terminan siempre en ≤1,1 s. La condición sigue siendo 0 animaciones finitas en curso; solo el margen de espera pasa a 15 s.
3. **El paso «Digital Lab stability (WebKit mobile ×20)» no corría** si fallaba un paso anterior. Ahora usa `!cancelled()`.

Nota: con un solo núcleo, el asistente se queda a propósito en el póster en móvil (`hardwareConcurrency ≤ 2` en puntero grueso, regla del PR #32). Es un artefacto de esa prueba local, no del CI.

Validación de los 18 puntos del encargo:

| # | Punto | Cubierto por |
| --- | --- | --- |
| 1 | Cuatro carpetas y nueve referencias | prueba «cuatro carpetas, nueve referencias…» |
| 2 | Asociación correcta de imágenes | ídem (archivo de cada hoja) |
| 3 | Contadores dinámicos | ídem (`3 proyectos`, `4 proyectos`, `1 proyecto`, `1 referencia`) |
| 4 | Ensamblado | prueba «entrada al hacer scroll…» y grabación |
| 5 | Hover | capturas `despues-1440-hover`, `despues-1024-hover` y grabación |
| 6 | Apertura y cierre | prueba «abrir, una sola carpeta abierta…» |
| 7 | Una sola carpeta abierta | ídem |
| 8 | Interacción táctil | prueba «táctil: la bandeja…» (390, 375 y 768 con `hasTouch`) |
| 9 | Teclado | prueba «teclado: Enter y Space…» |
| 10 | Enlaces a todos los proyectos | pruebas de catálogo y de navegación a la ficha |
| 11 | Movimiento reducido | proyecto mobile-375 y captura `movimiento-reducido-1440` |
| 12 | Sin JavaScript | prueba «sin JavaScript…» y capturas `sin-js-*` |
| 13 | Sin overflow | prueba «sin desbordamiento horizontal…» |
| 14 | Sin solapamientos | ídem (ni con el CTA ni con «Soluciones por sector») y prueba del abanico seleccionable |
| 15 | NEXO Assistant | dos pruebas propias y la suite del asistente |
| 16 | Digital Lab | suite V6 en Chromium y repetición ×20 en WebKit móvil (CI) |
| 17 | Sin regresiones en el portafolio | suites `v5b-*` |
| 18 | Rendimiento | §9 |

Pruebas existentes adaptadas (solo donde esperaban las seis filas antiguas):

- `nexo-v6-p3-commercial`: el bloque pasa de 6 filas a las 9 hojas, con el `href` en la propia hoja. La versión sin JS espera 9.
- `nexo-v6-prototype`: también 9 referencias. Se sustituye la frase de la fila del ecosistema LlevaKí por «4 proyectos en la carpeta de apps».
- `v5b-p2-portfolio` (Home → Portafolio → Home): ahora abre la carpeta de apps y pulsa Mouly (en táctil, en la bandeja; en escritorio, por la franja superior de su hoja).

No se relajó ninguna aserción de accesibilidad, colisiones ni rendimiento.

## 12. Evidencias (`docs/evidence/nexo-v6-p4-a/`)

| Qué | Archivos |
| --- | --- |
| Sección anterior | `antes-seccion-{1440,768,390}.webp` |
| Comparativas antes/después | `comparativa-{1440,768,390}.jpg` |
| Carpetas cerradas en los 7 tamaños | `despues-{375,390,430,768,1024,1440,1920}-cerradas.webp` |
| Hover | `despues-1440-hover.webp`, `despues-1024-hover.webp` |
| Cada carpeta abierta | `despues-{390,768,1440,1920}-abierta-carpeta-{web,apps,sistemas,concepto}.webp` |
| Apps desplegadas en móvil | `despues-390-abierta-carpeta-apps.webp`, `despues-390-bandeja-apps-desplazada.webp` |
| Robot | `robot-390-bandeja-apps.webp`, `robot-1440-carpeta-abierta.webp` |
| Sin JS y movimiento reducido | `sin-js-{1440,390}.webp`, `movimiento-reducido-1440.webp` |
| Grabación (entrada, hover, apertura, cambio de carpeta y Escape) | `grabacion-carpetas-1280.webp`: WebP animado, porque el entorno no tiene ffmpeg para vídeo |

## 13. Riesgos residuales

1. **WebKit/Safari y `backdrop-filter` + `clip-path: path()`.** Están soportados, pero conviene revisar en un iPhone real el acabado del cristal y el rendimiento al abrir. Si el cristal no se aplica, entra el respaldo opaco.
2. **Abanico en escritorio.** Como en el original, solo la hoja delantera se ve entera; las demás muestran su franja con nombre y suben al pasar. Las capturas completas están en `/portafolio`.
3. **Altura.** En 2 × 2 (1024–1439 px) el hueco reservado para el abanico deja un espacio generoso entre filas.
4. **Prueba `v5b-p2 … índice` en mobile-375.** Puede fallar con la máquina saturada, igual que la ya conocida `v4-1 scroll reveal records`.
5. **Montaje de la escena 3D del asistente (PR #32, sin cambios aquí).** Su tarea larga (~1 s en local, 3 s o más con la CPU saturada) puede retrasar un clic en una carpeta si coincide con él. Está acotado: el asistente espera 1,8 s de calma y como máximo 6 s a que terminen las animaciones. Para reducirlo habría que tocar el asistente, y eso necesita autorización.
6. **CI.** El trabajo de WebKit suma la repetición ×20 del Laboratorio, unos minutos más (el límite del job pasa de 35 a 45 min).

## 14. Estrategia de reversión

- **Completa:** revertir el commit de este PR. Vuelve la lista de filas, y el resto de la Home, el asistente y el portafolio no dependen de estos archivos.
- **Parcial:** en `V6Material` (`src/components/v6/v6-sections.tsx`), sustituir `<ProjectFolders …/>` por la lista anterior. `src/components/shadcn/glass-folder-cards.*` y `src/components/v6/project-folders.*` pueden quedar sin uso o borrarse.
- **CI:** quitar el paso «Digital Lab stability (WebKit mobile ×20)» del flujo cross-browser no afecta a nada más.

## 15. Dictamen

**GO condicionado.** La implementación cumple el encargo en Chromium (funcionalidad, accesibilidad, rendimiento, CLS 0, sin dependencias y robot intacto). Queda condicionada a:

1. CI verde en «Website QA» y «Portfolio cross-browser», incluida la repetición ×20 del Laboratorio en WebKit móvil.
2. La revisión visual del propietario en la preview de Vercel, idealmente también en un iPhone real.
