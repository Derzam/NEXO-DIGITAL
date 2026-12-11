# NEXO-V6-P4-B — Servicios como galería cinematográfica

**Estado:** Draft, con el refinamiento R1 (§9). Pendiente de revisión de Alex. No fusionar sin su autorización.
**Base:** `main` en `b143441` (P4-A fusionado).
**Dirección:** B, «Cinematic Service Gallery», elegida por Alex el 2026-12-11 a partir de la exploración P4-B-PRE ([canvas](https://claude.ai/artifact/Ak8L7cUcxeDFUvVLLX6Fgr)).

## 1. Qué cambia

La sección `#servicios` de la Home deja de ser una lista de filas y pasa a ser una galería por capítulos:

- **Escritorio (≥1024 px, con movimiento permitido).** La sección se queda fijada bajo la navegación. Cada capítulo ocupa el escenario completo: numeral monumental, título, descripción, enlaces a sus páginas de servicio, lo que incluye, y una escena 3D dibujada con CSS. El desplazamiento pasa de un capítulo a otro, con una transición de profundidad (el capítulo saliente se acerca y se desvanece, el entrante sube desde el fondo). Un índice inferior con 6 botones permite saltar a cualquier capítulo y muestra el progreso.
- **Móvil, tableta, movimiento reducido y sin JavaScript.** Los capítulos se apilan como bloques completos (copia y escena), todos visibles, sin fijado ni índice.

Cabecera de la sección sin cambios: «02 Servicios», «Lo que imaginas, lo construimos.» y el mismo párrafo.

## 2. Contenido: una sola fuente

Todo sale de `src/lib/content.ts` (`services`). Los 9 servicios se agrupan en 6 capítulos, igual que en la exploración:

| Capítulo | Etiqueta | Servicios (slug) |
| --- | --- | --- |
| 01 Desarrollo web | Web | sitios-corporativos, landing-pages |
| 02 Software empresarial | Software | sistemas-web |
| 03 Aplicaciones móviles | Apps | aplicaciones-moviles |
| 04 Automatización | Flujos | automatizacion |
| 05 Inteligencia artificial | IA | inteligencia-artificial |
| 06 Complementos | APIs · QA · SEO | integraciones, auditoria-qa, seo |

Descripción = `short` del primer servicio del capítulo. «Incluye» = viñetas del servicio (o la primera de cada uno en capítulos múltiples). Si falta un slug, la compilación falla. Los 9 enlaces `/servicios/{slug}` se mantienen, una vez cada uno.

## 3. Archivos

- `src/components/v6/service-gallery.tsx` (nuevo, cliente): galería, escenas CSS, índice y script de arranque.
- `src/components/v6/service-gallery.module.css` (nuevo).
- `src/components/v6/v6-sections.tsx`: `serviceChapters` y nuevo `V6Services`.
- `src/components/v6/v6.module.css`: `.servicesHead`.
- `tests/e2e/nexo-v6-p4-b-services.spec.ts` (nuevo), registrado en `playwright.config.ts` (incluido mobile-375 con movimiento reducido) y `playwright.browsers.config.ts`.
- `tests/e2e/home-refinement.spec.ts`: el selector de «fila» pasa de `#servicios li` a `#servicios [data-sg-chapter]` (ahora cada capítulo contiene su propia lista de enlaces). La comprobación es la misma: sin revelado pendiente y sin animaciones antes del clic.
- `.github/workflows/portfolio-cross-browser.yml`: rutas de la spec nueva y de `src/lib/content.ts`.

Sin dependencias nuevas.

## 4. Decisiones técnicas

- **Modo decidido antes del primer pintado.** Un script en línea pone `data-mode="pin"` si se cumple `(min-width:1024px) and (prefers-reduced-motion: no-preference)`. Así no hay salto de diseño (CLS 0) y sin JavaScript queda apilado.
- **Fijado con `position: sticky`**, sin librerías. La altura del recorrido es `100svh − nav + 5 × 60svh`. El capítulo activo se calcula con un solo listener de scroll pasivo y `requestAnimationFrame`; `ResizeObserver` recalcula la geometría.
- **Sin animaciones infinitas.** La profundidad de la escena va ligada al desplazamiento (`--sg-progress`). Una animación infinita impedía que las esperas de las pruebas (y el montaje diferido de la escena 3D del asistente) terminaran.
- **Teclado.** Al enfocar un enlace de un capítulo oculto, la galería salta a ese capítulo, así el foco nunca queda invisible. Los capítulos inactivos tienen `pointer-events: none`.
- **Índice accesible.** Son botones (no enlaces, para no alterar el recuento de 9 enlaces de servicio), de 44 px de alto, con `aria-current="step"`. El nombre accesible contiene el texto visible («Ir al capítulo 05 IA: Inteligencia artificial»), como pide WCAG 2.5.3.
- **Ratón viajero K0–K4 intacto.** La escena vive dentro del carril (`data-v6-lane`, ≤78 % del ancho), y el ratón sigue en el margen derecho. La sección es más alta, así que el tramo K2→K3 se alarga, sin cambios en `v6-motion.tsx`.
- **NEXO Assistant sin cambios.** El robot no se solapa con el índice ni con los enlaces (la prueba de colisiones del asistente pasa).

## 5. Comprobaciones locales (Chromium)

- Specs de la Home afectadas: home-proposal, home-refinement, nexo-v6-home, nexo-v6-p3-commercial, nexo-assistant: **196 pasan**, 6 omitidas por diseño.
- Spec nueva: **29 pasan**, 3 omitidas (prueba del carril solo en escritorio).
- Axe WCAG 2.1 AA: la Home completa y `#servicios` sin incidencias.
- Sin JavaScript: modo apilado, 9 enlaces, todos los capítulos visibles.
- Movimiento reducido: modo apilado.
- Desbordamiento horizontal: 0 px a 360 y 1440 px.
- `tsc` y `eslint` limpios; `npm run build` correcto.

Firefox, WebKit y las 20 repeticiones del Digital Lab en WebKit móvil se validan en el CI («Portfolio cross-browser»), porque esos navegadores no se pueden descargar en esta sesión.

## 6. Rendimiento (build de producción local, red sin limitar)

| | Escritorio antes | Escritorio después | Móvil antes | Móvil después |
| --- | --- | --- | --- | --- |
| LCP (3 cargas, ms) | 344 / 212 / 200 | 244 / 224 / 232 | 372 / 572 / 404 | 416 / 428 / 564 |
| CLS | 0 | 0 | 0 | 0 |
| JS inicial | 274,4 KB | 276,0 KB | 266,0 KB | 268,3 KB |
| Tarea larga máx. | 1053 ms | 1009 ms | 1115 ms | 1071 ms |

La tarea larga máxima es la escena 3D del asistente, igual que antes. El coste de la galería es de unos 2 KB de JS.

Datos completos: `docs/evidence/nexo-v6-p4-b/rendimiento-*.json`.

## 7. Evidencias

`docs/evidence/nexo-v6-p4-b/`:
- `antes-servicios-1440.webp`, `antes-servicios-390.webp`
- `p4b-1440-entrada.webp`, `p4b-1440-cap1…6.webp`
- `p4b-390-seccion.webp`

## 8. Fuera de alcance

No se tocan: el Hero, el ratón viajero K0–K4, el Digital Lab, Proyectos destacados (Glass Folder Cards), el Portafolio, NEXO Assistant, Soluciones por sector ni el Proceso de trabajo. P4-C y P4-D no se han empezado.

## 9. R1 — Refinamiento cinematográfico premium (2026-12-11)

Alex aprobó la estructura (dirección B, seis capítulos, escenario fijado, transiciones de profundidad, índice, scroll), pero pidió sustituir las escenas, que parecían wireframes, por composiciones al nivel de Glass Folder Cards. No se ha reconstruido la galería: se han rehecho solo las escenas y su movimiento.

### 9.1 Escenas

Las escenas están en `src/components/v6/service-scenes.tsx` y `service-scenes.module.css`. Las capturas son las mismas, ya autorizadas, que usa el portafolio (`public/images/projects`), servidas con `next/image` en carga diferida y prioridad baja. No hay imágenes de stock.

| Capítulo | Escena |
| --- | --- |
| 01 Web | Dos ventanas de navegador flotantes en profundidad, con barra y dirección: Centro Psicológico Dharma (`centropsicologicodharma.com`) y Sweets by Kate. Sweets no muestra dominio, porque aún no está definido. |
| 02 Software | ORVENTI como núcleo administrativo, con el distintivo «Demo · datos de prueba». Alrededor, los módulos conectados: Mouly · recepción (captura real), Inventario y Reportes (dibujados, sin cifras). |
| 03 Apps | Tres dispositivos con marco, isla, botones laterales y reflejo, con las capturas de LlevaKí Rider, Delivery y Negocios en su proporción original. |
| 04 Automatización | Flujo Evento → Procesamiento → Validación → Acción, con iconos, raíl, paquetes de datos y un registro «Ejecución de ejemplo». Lleva la etiqueta «Ejemplo ilustrativo», así que no se presenta como una automatización real conectada. |
| 05 IA | Núcleo neuronal en SVG: halo, tres órbitas, nodos luminosos, sinapsis y anillos. Debajo, una «Conversación ilustrativa» con la pregunta, el indicador de procesamiento y la respuesta. |
| 06 Complementos | Tres módulos conectados: API (petición y respuesta JSON, 200 OK), QA (cuatro comprobaciones que se validan) y SEO (resultado de búsqueda y estructura h1–h3). |

### 9.2 Movimiento

Para cada capítulo, la galería escribe tres variables mientras se desplaza la página:

- `--sg-local` (de −1 a 1): posición del capítulo respecto al escenario.
- `--sg-near` (de 0 a 1): lo cerca que está de ocuparlo.
- `--sg-flow` (de 0 a 1): avance dentro del capítulo.

Cada escena las usa a su manera:

- **Web:** las ventanas se separan en profundidad y un reflejo cruza el cristal.
- **Software:** los módulos se acoplan al núcleo, las barras crecen y las conexiones avanzan.
- **Apps:** los teléfonos se abren en abanico y giran.
- **Automatización:** el raíl se llena, los nodos se encienden por turno, los paquetes recorren el flujo y el registro avanza.
- **IA:** las órbitas giran y las sinapsis fluyen; la conversación pasa de la pregunta al procesamiento y a la respuesta.
- **Complementos:** los módulos llegan, se completa la respuesta de la API, se marcan las comprobaciones de QA y se construye la estructura SEO.

Todo depende del desplazamiento, así que es reversible. No hay animaciones infinitas: la spec lo comprueba, porque bloquearían el montaje del asistente 3D. En móvil, cada escena se reproduce al cruzar la pantalla. Con movimiento reducido o sin JavaScript, las escenas se muestran completas y en reposo.

Además, al enfocar con el teclado un enlace de un capítulo oculto, el salto se repite en el siguiente fotograma. Así gana al desplazamiento automático del navegador.

### 9.3 Móvil

- Escenas de 228–261 px (antes 230), legibles gracias a mínimos de tamaño de texto.
- «Incluye» pasa a una sola línea de texto.
- Sección de 3589 px a 390 px, frente a 3774 px antes del R1.
- Enlaces de 44 px.
- En contenedores estrechos se omiten piezas secundarias: Inventario, el registro del flujo y la estructura SEO.

### 9.4 Matriz de 7 resoluciones

Datos en `docs/evidence/nexo-v6-p4-b/r1/matriz-7-resoluciones.json`.

| Ancho | Modo | Altura de la sección | Desbordamiento | Borde del carril |
| --- | --- | --- | --- | --- |
| 375 | apilado | 3579 px | 0 | 94,4 % |
| 390 | apilado | 3589 px | 0 | 94,6 % |
| 430 | apilado | 3721 px | 0 | 94,4 % |
| 768 | apilado (2 columnas) | 2784 px | 0 | 94,5 % |
| 1024 | fijado | 3412 px | 0 | 78 % |
| 1440 | fijado | 4004 px | 0 | 78 % |
| 1920 | fijado | 4729 px | 0 | 78 % |

En modo fijado, la escena nunca pasa del 78 % del ancho, así que el margen del ratón viajero queda libre.

### 9.5 Rendimiento

- El LCP sigue siendo el ratón del hero, a unos 200–216 ms en móvil 390 en local.
- Las capturas de las escenas se piden después del LCP: son diferidas y de prioridad baja.
- Al cargar se descargan unos 80 KB más de imagen en escritorio (`next/image` a 828–1080 px).
- CLS 0.
- JS: +2,6 KB.
- Datos: `docs/evidence/nexo-v6-p4-b/r1/rendimiento-r1.json`.

### 9.6 QA

**Chromium local.** Pasan las specs de la Home y la spec de la galería. Se añadieron dos pruebas R1:
- Capturas autorizadas, avisos honestos y ninguna animación infinita.
- Movimiento ligado al scroll y reversible.

**CI sobre 31b6075.** Todos los jobs en verde:

| Job | Resultado |
| --- | --- |
| Website QA | 665 pasan |
| Firefox | 196 pasan |
| WebKit | 298 pasan y 2 intermitentes que pasan al reintentar |
| Lab ×20 en WebKit móvil | 40/40 |

**Correcciones durante el CI:**
- **Prueba axe de /v6.** El nuevo botón «02 Software» del índice coincidía con el botón «Software» del Lab. La búsqueda se acotó a `#laboratorio` con nombre exacto.
- **Rendimiento en WebKit.** WebKit pinta por software en el CI. En la primera versión del R1 repintaba, en cada fotograma del scroll, sombras grandes, desenfoques y capturas en 3D. Con eso, las pruebas que esperan fotogramas agotaban el tiempo: /v6 responsive, la bandeja de carpetas y las colisiones. Se corrigió así:
  - Cada pieza animada tiene su propia capa (`will-change`).
  - Sombras más ligeras, sin `filter` ni `mix-blend-mode`.
  - Solo se escriben las variables que cambian.
  - El job de WebKit bajó de 26 a 18 minutos.
- **Prueba R1 de movimiento.** Ahora espera el fotograma que aplica el scroll antes de leer.

**Roce intermitente del robot con las carpetas (autorizado por Alex, commits 46f97a1 y 9837ae6).** La prueba de colisiones del asistente fallaba a veces en WebKit y pasaba al reintentar: el robot rozaba un 11 % la carpeta «Estudio conceptual».

- **Cómo se diagnosticó.** WebKit no se puede instalar en esta sesión, así que se lanzaron pruebas de diagnóstico en el CI de WebKit desde una rama aparte (`claude/project-thread-jkng6k`, no se fusiona). Registraban, tras cada scroll, los fotogramas largos, cuándo decide moverse el robot y el estado de su transición.
- **Causa 1, corregida.** WebKit a veces deja la transición de desplazamiento del robot congelada en su primer fotograma (`startTime` y `currentTime` en 0) cuando empieza durante un pintado largo. El esquive ya había decidido apartarse, pero el robot se quedaba encima de la carpeta. Ahora, si a los 0,2 s el desplazamiento no ha empezado, o a los 0,7 s sigue en marcha, se completa al instante. El aspecto no cambia: el robot llega al mismo sitio que antes.
- **Causa 2, propia del CI.** La primera vez que las carpetas entran en pantalla, WebKit pinta su cristal (`backdrop-filter`) por software y produce fotogramas de 0,6 a 1 s. En una variante de diagnóstico sin ese desenfoque, los fotogramas largos desaparecen. Mientras tanto el esquive no puede ejecutarse, así que el robot se aparta entre 1,3 y 1,7 s después del scroll. La prueba exige hacerlo en 2 s. Alex decidió (2026-12-11) conservar íntegro el cristal y el diseño del robot y de las carpetas, y no flexibilizar la prueba: el residual queda documentado en §9.8.
- **Resultado.** Con la prueba de colisiones repetida 8 veces por proyecto WebKit y sin reintentos, fallaron 3 de 24 ejecuciones en 9837ae6. En una segunda tanda de 24, ninguna. En el CI del PR sigue apareciendo como intermitente y pasa al reintentar. Chromium, Firefox y la prueba de las carpetas siguen en verde.

### 9.7 Evidencias R1

En `docs/evidence/nexo-v6-p4-b/r1/`:
- `comparativa-0N-*.jpg`: antes y después de las seis escenas.
- `despues-1440-cap1…6.webp`
- `movil-{375,390,430}-*.webp`: los seis capítulos en cada ancho.
- `matriz-*.webp`
- `grabacion-transiciones-1440.webp`: WebP animado de todo el recorrido fijado, de la entrada al capítulo 6.

### 9.8 Dictamen final y riesgos residuales (2026-12-11)

**CI del último commit (58f83da), sin reintentos necesarios:**

| Job | Resultado |
| --- | --- |
| Website QA (Chromium) | 665 pasan |
| Firefox | 196 pasan |
| WebKit (escritorio, móvil, tableta) | 300 pasan, 0 intermitentes |
| Laboratorio ×20 en WebKit móvil | 40/40 |

**Dictamen.** El R1 de la galería de servicios cumple el encargo y está listo para la revisión visual de Alex. El PR #34 sigue en Draft hasta su aprobación visual y su autorización de fusión. No se toca el diseño del robot ni de Glass Folder Cards, ni su efecto de cristal. Las pruebas de colisiones no se han flexibilizado.

**Riesgos residuales:**

1. **Intermitente de WebKit en el CI: renderizado, no un fallo funcional demostrado.** Aunque en 58f83da salió verde, la prueba de colisiones puede volver a fallar alguna vez en WebKit del CI y pasar al reintentar. En las tandas de diagnóstico falló 3 de 24 veces y después 0 de 24. Se atribuye al renderizado por software y no a un fallo del esquive por cuatro motivos:
   - El esquive sí decide apartar al robot, pero lo hace entre 1,3 y 1,7 s después del scroll, porque en el CI el primer pintado del cristal de las carpetas produce fotogramas de 0,6 a 1 s.
   - En la variante de diagnóstico sin `backdrop-filter`, esos fotogramas largos desaparecen y la prueba no falla.
   - En Chromium del CI, que también pinta sin GPU, y en Firefox no ocurre.
   - La prueba exige que el robot se aparte en 2 s y sigue con ese límite.

   No se ha verificado en dispositivos reales con Safari (iPhone, iPad o Mac), porque esta sesión no tiene acceso a ellos. Si el robot tapara una carpeta durante más de un instante en Safari real, sería un fallo funcional y habría que reabrir el caso.
2. **Transiciones bloqueadas de WebKit, mitigadas.** Si WebKit congela el desplazamiento del robot, el asistente lo completa a los 0,2 s o, como mucho, a los 0,7 s (commits 46f97a1 y 9837ae6). En ese caso extremo el robot llega de golpe en lugar de deslizarse. El sitio final es el mismo.
3. **Coste de pintado del cristal en equipos sin aceleración gráfica.** Es la misma causa del punto 1, aplicada a usuarios con navegadores que pintan por software. Por decisión de Alex no se reduce el efecto.

**Ramas de diagnóstico.** `claude/project-thread-jkng6k` solo contiene pruebas temporales del diagnóstico. No se fusiona y puede borrarse.
