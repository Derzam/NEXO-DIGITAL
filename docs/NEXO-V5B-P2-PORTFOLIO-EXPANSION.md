# NEXO-V5B-P2 · Ampliación del portafolio con proyectos reales

**Rama:** `feat/nds-portfolio-v5b-p2-real-projects` · **Base:** `main` @ `41e92af` (PR #29 fusionado) · **Fecha:** 2026-12-10 · **PR:** Draft, sin fusionar

## 1. Resumen ejecutivo

El portafolio pasa de tres a **nueve referencias**: ORVENTI, el ecosistema LlevaKí separado en tres aplicaciones (App Delivery, Rider y Negocios) más su sitio web público (llevaki.com), Mouly Inventarios, Centro Psicológico Dharma, Sweets by Kate y el Estudio conceptual. Todas viven en una sola fuente de datos tipada y se presentan con el mismo carrusel 3D, que ahora admite cuatro variantes: ventana de sistema, smartphone, ventana de navegador y concepto.

Además se añaden filtros por categoría, el índice del hero se reorganiza para nueve entradas sin tocar NEXO/DIGITAL ni volver a introducir capturas en el hero, y la sección «Material» de la Home resume los proyectos destacados con un enlace directo a cada uno.

Las siete capturas nuevas se trataron solo como presentación: recorte de las barras del sistema y del navegador, y conversión a WebP. En App Delivery se anonimizaron el nombre, la dirección y las iniciales. Los originales no entran en `public/` ni en el historial de Git.

**Dictamen: GO, pendiente del CI final** (§21). El propietario confirmó el 2026-12-10 que tiene autorización de las marcas, que «Pan nuestro» es contenido de pruebas creado por él y que el dominio de Sweets by Kate no se define por ahora. El PR sigue en Draft hasta su autorización expresa.

## 2. Estado inicial del repositorio

- `main` en `41e92af` («fix(portafolio): eliminar maquetas ORVENTI y LlevaKí del hero»). El PR #29 se fusionó el 2026-12-10 a las 18:10 UTC.
- El portafolio V5B-R1 tenía tres referencias, un índice de tres entradas y el hero sin imágenes, como dejó el PR #29.
- La Home V6 (dirección A) importa `portfolioProjects` en `V6Material`.
- Pruebas que esperaban tres referencias: `v5b-portfolio.spec.ts`, `cross-browser/portfolio-engines.spec.ts`, `v5-conversion-foundations.spec.ts`, `v6-showcase.spec.ts` y `nexo-v6-prototype.spec.ts`. Todas se actualizaron (§18) sin reducir su cobertura.

## 3. Inventario de proyectos

Las capturas se identificaron por su contenido, no por el nombre de archivo: los archivos subidos no seguían el orden de la tabla del encargo.

| N.º | Proyecto | Presentación | Filtro | Recurso público | Naturaleza publicada |
|---|---|---|---|---|---|
| 01 | ORVENTI | `desktop-system` | Sistemas empresariales | `orventi.webp` (sin cambios) | Referencia tecnológica · entorno Demo |
| 02 | LlevaKí App Delivery | `mobile-app` | Aplicaciones móviles | `llevaki-delivery.webp` 714×1371 | Aplicación desarrollada por Nexo |
| 03 | LlevaKí Rider | `mobile-app` | Aplicaciones móviles | `llevaki-rider.webp` 714×1430 | Aplicación desarrollada por Nexo |
| 04 | LlevaKí Negocios | `mobile-app` | Aplicaciones móviles | `llevaki-negocios.webp` 714×1431 | Aplicación desarrollada por Nexo |
| 05 | LlevaKí Sitio web | `website` | Sitios web | `llevaki-web.webp` 1887×861 | Sitio web de la plataforma · llevaki.com |
| 06 | Mouly Inventarios | `mobile-app` | Aplicaciones móviles | `mouly-inventarios.webp` 714×1352 | Desarrollo para cliente · Frigorífico Mouly |
| 07 | Centro Psicológico Dharma | `website` | Sitios web | `centro-psicologico-dharma.webp` 1901×912 | Sitio web de cliente |
| 08 | Sweets by Kate | `website` | Sitios web | `sweets-by-kate.webp` 1896×842 | Sitio de cliente · catálogo sin pagos |
| 09 | Estudio conceptual | `concept` | Conceptos | (visual existente) | Concepto · no es cliente ni producto entregado |

LlevaKí Sitio web se añadió a petición del propietario después de la primera entrega del PR. Los anclajes públicos se conservan. App Delivery mantiene el identificador `llevaki`, así que `#proyecto-llevaki` sigue funcionando, y `#proyecto-orventi` y `#proyecto-estudio-conceptual` no cambian. `public/images/projects/llevaki.webp` se conserva porque `/servicios` (`project-showcase.tsx`) lo sigue usando.

## 4. Arquitectura de datos

`src/components/portfolio/projects.ts` es la única fuente de datos para el índice, los filtros, el carrusel y la Home. `PortfolioProject` incorpora:

- `presentation: ProjectPresentation`, que toma los valores `"desktop-system" | "mobile-app" | "website" | "concept"`.
- `filter: ProjectFilter` y la lista `projectFilters` con las etiquetas visibles.
- `shortName`, `family` (ecosistema LlevaKí), `indexLabel` (categoría breve para el índice), `sector` y `client`.
- `tone`, que suma `indigo`, `emerald`, `lavender` y `plum` como acentos de marca localizados.
- `action` y `secondary` (`{ label, href? | whatsapp? }`), que se resuelven en `portfolio-sections.tsx`.
- `publicUrl`, solo si está verificada, y `featured`, que controla el resumen de la Home.

No se crearon componentes por proyecto: `ProjectCard3D` y `ProjectCarousel` siguen siendo únicos.

## 5. Variantes de presentación

Las cuatro variantes comparten el mismo objeto en capas (cubierta, lomo, canto, página y respaldo), el mismo giro hacia el puntero, la misma apertura y el mismo botón accesible. Cada una se selecciona con `data-presentation` en el escenario.

- **A · Sistema (ORVENTI):** sin cambios de geometría ni de estilo.
- **B · Smartphone:** el escenario es 1:1 en escritorio, 16:13 en tablet, 4:5 en móvil y 1:1 en móviles bajos (alto de 700 px o menos). El teléfono ocupa el 86 % del alto. La proporción del objeto se calcula desde la captura (`--pf-object-ratio`), con lo que el WebP no se deforma ni se recorta: la prueba E2E mide una diferencia de proporción menor de 0,03. El marco es negro de 1,15cqh, con un anillo con el tono de la app y un punto de cámara, sin logotipos de fabricantes. Al abrirse, cubierta y ficha quedan centradas en el escenario (desplazamiento = (escala − 1) / 2).
- **C · Navegador (LlevaKí Sitio web, Dharma, Sweets):** ventana con barra y dominio. La proporción es `1 / (alto/ancho + barra)`, así que la captura entra completa. Al abrirse, el objeto se reduce (escala 0,62; 0,5 en 480 px o menos) para que cubierta y página quepan sin tocar el borde del escenario.
- **D · Concepto:** sin cambios.

## 6. Tratamiento de imágenes

El script es `process_captures.py` y queda fuera del repositorio porque trabaja con los originales. No se usó inteligencia artificial: solo se aplicaron recortes rectangulares y los marcadores de §7.

| Recurso | Tratamiento |
|---|---|
| Negocios | Se retiró la barra de estado de Android (72 px) y la barra del sistema. La barra de pestañas propia de la app (Inicio, Pedidos, Menú, Negocio) se conserva entera. |
| Rider | Se retiraron la barra de estado y la del sistema. La barra del sistema tapaba un pie de texto de la app («Acceso protegido…»), que quedó fuera. La tarjeta de acceso está completa. |
| App Delivery | Se retiró la barra de estado. **Limitación:** la barra del sistema estaba superpuesta a la barra de pestañas de la app, y quitarla sin reconstruir píxeles era imposible. Se recortó por encima de esa barra, así que las pestañas no aparecen. |
| Mouly | El mismo caso que App Delivery: el recorte va por encima de la barra de pestañas y del botón flotante superpuestos. |
| Dharma | Se retiraron la franja superior del navegador (10 px) y la barra de desplazamiento (11 px). |
| Sweets by Kate | Se retiró la franja superior del navegador (5 px). |
| LlevaKí Sitio web | Captura de llevaki.com aportada por el propietario. Se retiró la línea superior del navegador (1 px). |

Todos los recursos se exportaron a WebP con calidad 86, sin EXIF ni XMP (lo comprueba una prueba). Pesan entre 34 y 96 KB cada uno, 438 KB los siete. Se sirven con `next/image` a tamaños adaptados: 256 a 384 px de ancho para los teléfonos y 640 px para las ventanas.

## 7. Verificación de privacidad

- **App Delivery:** el nombre de la persona usuaria, el código de ubicación con la dirección de entrega y las iniciales del avatar se reemplazaron por marcadores neutros: barras tipo *skeleton* y un pictograma genérico de persona. Se comprobó visualmente que no queda ningún resto legible.
- No aparecen credenciales, correos, tokens ni identificadores. Rider muestra solo el texto de ejemplo del campo (`ejemplo@correo.com`) y una contraseña enmascarada.
- **Indicadores comerciales:** Negocios y Mouly muestran valores en cero en el momento de la captura, sin ventas ni cantidades reales.
- **Dharma:** es la Home pública del sitio. Muestra a personas del equipo en el vídeo del hero, el mismo contenido que publica el cliente, y ningún dato clínico ni de pacientes.
- **Originales:** quedaron fuera del repositorio. No están en `public/` ni en ningún commit, y una prueba verifica la lista cerrada de archivos de `public/images/projects/` y que no haya PNG de captura en `public/`.
- **LlevaKí Sitio web:** es la Home pública de llevaki.com, sin datos personales.
- **Confirmado por el propietario (2026-12-10):**
  1. Tiene autorización para publicar las marcas y capturas de Frigorífico Mouly, Centro Psicológico Dharma y Sweets by Kate.
  2. «Pan nuestro», visible en App Delivery y Negocios, es una imagen que el propietario creó para el modo de pruebas. No es un comercio real, así que no requiere autorización ni anonimización.

## 8. Cambios en el hero y el índice

- El hero sigue siendo **tipográfico**: no tiene `img` ni `figure` (lo comprueba una prueba). NEXO/DIGITAL, la animación de letras, InkSpotlight, la profundidad, los CTA y la intro no cambian.
- **Índice de nueve entradas:**
  - **Escritorio (1200 px o más):** STUDIO conserva su lugar junto a NEXO y las nueve referencias forman una rejilla de 3 × 3 bajo DIGITAL, a la derecha de la propuesta. La caja del índice no intercepta el puntero, solo los enlaces. En pantallas bajas (760 px de alto o menos) la categoría breve se oculta visualmente para que quepa la tercera fila; sigue disponible para lectores de pantalla.
  - **Tablet:** STUDIO encabeza el índice, con 2 columnas en 768 px y 3 a partir de 900 px. Con nueve entradas, la variante horizontal de 1024 × 768 que flotaba en la esquina dejaba de caber, así que el índice queda en el flujo, bajo la propuesta.
  - **Móvil:** lista vertical con categoría breve.
- **Ecosistema LlevaKí:** primero se probó una fila agrupada con tres accesos. Montaba sobre DIGITAL en escritorio y se descartó. Las tres apps y el sitio web conservan un acceso individual con el prefijo «LlevaKí» atenuado y numeración contigua (02–05).
- Los textos no bajan de 12 px en las categorías ni de 15 px en los nombres. Las capturas de 1280 × 720 a 1920 × 1080 no muestran solapamientos.

## 9. Funcionamiento de los filtros

- Los filtros son **Todos (9) · Sitios web (3) · Sistemas empresariales (1) · Aplicaciones móviles (4) · Conceptos (1)**. Son botones de alternancia (`aria-pressed`) dentro de un grupo con nombre accesible, y cada uno muestra su recuento.
- Al cambiar de filtro, el contador (`01 / 04 · Aplicaciones móviles`), los indicadores y las flechas se recalculan, y la pista vuelve a la primera referencia.
- Las referencias filtradas siguen en el HTML con `hidden`. Un anclaje a una referencia oculta (`#proyecto-…`) devuelve el filtro a «Todos» y muestra la diapositiva. Funciona desde el índice del hero, desde la Home y con `hashchange`.
- **Sin JavaScript:** los filtros no se muestran (se renderizan con `hidden` en el servidor y se activan con `useSyncExternalStore`) y las nueve referencias quedan visibles en la fila con scroll-snap.
- La arquitectura no cambió: los filtros solo deciden qué diapositivas son visibles.

## 10. Evolución del carrusel 3D

Se conservan las flechas, los indicadores numerados, el contador `aria-live`, el teclado (←/→, Enter, Escape), los gestos táctiles, el scroll-snap, la apertura y el cierre, el movimiento reducido, la navegación sin JavaScript y los anclajes. No hay reproducción automática.

- Los nueve indicadores caben en 375 px (botones de 36 × 44 px, separación de 4 px; envuelven en dos filas). No hay desbordamiento horizontal en ningún ancho de la matriz.
- En una columna, la pista iguala la altura de las nueve diapositivas y el título quedaba desplazado. Ahora el espacio sobrante se coloca al final (`align-content: start`).
- - **Anclaje directo en WebKit:** en Safari, la carga directa de `/portafolio#proyecto-…` no siempre dejaba el título a la vista porque el desplazamiento nativo ocurría antes de que las fuentes y la pista estuvieran listas. Un efecto inicial espera a `document.fonts.ready` y repite el desplazamiento de la pista y de la diapositiva.
- La ficha textual añade cliente y sector (`<dl>`) y CTA secundarios configurables. Los enlaces externos anuncian «(se abre en una pestaña nueva)» a los lectores de pantalla.

## 11. Cambios en la Home

Solo cambia la sección «Material» (`V6Material`). Muestra **seis filas**: ORVENTI, Ecosistema LlevaKí (una fila para App Delivery, Rider, Negocios y Sitio web), Mouly Inventarios, Centro Psicológico Dharma, Sweets by Kate y Estudio conceptual, que sigue identificado como exploración.

Cada fila enlaza a su anclaje en `/portafolio`, y «Ver el portafolio completo →» se mantiene. El texto introductorio dice ahora «Aplicaciones, sistemas y sitios web desarrollados por el estudio».

El hero, el ratón premium, K0–K4, el desvanecimiento móvil, Digital Lab, servicios, proceso, reseñas, FAQ, la navegación y el SEO no cambian.

## 12. Archivos modificados

- `src/components/portfolio/projects.ts`: modelo y nueve referencias.
- `src/components/portfolio/project-carousel.tsx` y `.module.css`: filtros, anclajes, variantes, tonos y metadatos.
- `src/components/portfolio/project-card-3d.tsx`: proporción por captura, smartphone y barra con dominio.
- `src/components/portfolio/portfolio-hero.tsx` y `.module.css`: índice de nueve entradas.
- `src/components/portfolio/portfolio-sections.tsx`: resolución de CTA y textos.
- `src/components/v6/v6-sections.tsx`: resumen de la Home.
- `public/images/projects/*.webp`: siete recursos nuevos.
- Pruebas: `tests/e2e/v5b-p2-portfolio.spec.ts` (nueva), además de `v5b-portfolio`, `v5-conversion-foundations`, `v6-showcase`, `nexo-v6-prototype`, `cross-browser/portfolio-engines`, `playwright.config.ts` y `playwright.browsers.config.ts`.
- Documentación: este informe y `docs/evidence/nexo-v5b-p2/`.

No se modificaron la base de datos, la API, la autenticación, las dependencias, las políticas SEO (se mantiene `noindex, follow`) ni el hero de la Home.

## 13. Funcionalidades verificadas y pendientes

Criterio: se publica lo que se ve en la captura o lo que el propietario declara sin condición. Lo que el encargo condicionaba a una verificación no se publica.

| Proyecto | Publicado | Pendiente (no publicado) |
|---|---|---|
| App Delivery | Exploración de comercios, búsqueda, categorías, sección de pedidos, favoritos, dirección de entrega y notificaciones (todo visible). | Seguimiento de pedidos. |
| Rider | Acceso exclusivo para repartidores autorizados, Google, correo electrónico y panel del repartidor (visible). | Pedidos asignados, gestión de entregas, seguimiento operativo y notificaciones. |
| Negocios | Las ocho funciones del encargo (todas visibles o descritas en la pantalla). | — |
| Mouly | Ingresos, inventario, unidades, lb/kg, historial, reportes semanales y mensuales, y panel. | Gestión de usuarios y permisos. |
| Dharma | Las funciones del encargo. Se verificó el sitio publicado: el título, el hero, las secciones y la coordinación por WhatsApp. El formulario solo prepara un mensaje y no reserva. | — |
| LlevaKí Sitio web | Hero con la experiencia móvil, cómo pedir, comercios locales, tarifa visible antes de confirmar, secciones para negocios y repartidores, registro y portal de negocios, contacto y diseño responsive (visibles en la captura). | — |
| Sweets by Kate | Las funciones declaradas por el propietario. | **Dominio de producción.** El propietario decidió no definirlo por ahora, así que el CTA «Visitar sitio web» no se activa. El CTA principal es «Solicitar un sitio web similar». |

**Enlaces verificados:** `https://llevaki.com` respondió con el título «LlevaKí | Pedidos y entregas en El Guabo»; las funciones se tomaron de la captura del propietario porque el cuerpo es una SPA. `https://centropsicologicodharma.com` respondió con el sitio esperado («Consultorio Dharma | Machala y El Guabo», hero «Somos tu mejor aliado para tu bienestar emocional»). Desde el contenedor de pruebas ambos hosts están bloqueados por la política de red, y se verificó con una consulta web externa.

## 14. Evidencias visuales

En `docs/evidence/nexo-v5b-p2/` (JPEG, DPR 1):

- **Hero:** `hero-{375x667,390x844,430x932,768x1024,1024x768,1440x900,1920x1080}.jpg`, con sus equivalentes `antes-hero-*.jpg` de `main` @ `41e92af`.
- **Índice:** `indice-{390,768,1440}.jpg`.
- **Carrusel y filtros:** `carrusel-1440.jpg`, `filtros-apps-1440.jpg` y `filtros-sitios-web-1440.jpg`.
- **Referencias:** `proyecto-0N-<id>-1440.jpg` para las nueve, más vistas 3D abiertas de ORVENTI, Negocios y LlevaKí Sitio web (`*-3d-abierto.jpg`).
- **Móvil y tablet:** `movil-{llevaki,sweets-by-kate,mouly-inventarios}-{390,768}.jpg` y Mouly abierto.
- **Home:** `home-material-{1440,390}.jpg`.

Las evidencias solo contienen la captura de App Delivery ya anonimizada.

## 15. Comparativa de rendimiento

Método, el mismo de NEXO-V6-P1-R2:

- Build de producción (`next build --webpack` y `next start`) con Chromium 1.64.
- Red emulada por CDP: 1,6 Mbps de bajada, 750 kbps de subida y 150 ms de latencia.
- Caché desactivada, 5 muestras por configuración (mediana; LCP con [mín–máx]) y Vercel Analytics bloqueado.
- Antes = `main` @ `41e92af`.

Son datos de laboratorio, no de campo. Se midieron con ocho referencias; la novena añade una diapositiva diferida (su imagen no se descarga en la carga inicial) y el HTML de su ficha.

| Configuración | FCP antes → después | LCP antes → después | CLS máx | Tareas largas | JS | Imágenes en la carga |
|---|---|---|---|---|---|---|
| /portafolio 1440×900 | 1144 → 1140 ms | 1144 [1128–1164] → **1140** [1096–1172] ms | 0,0014 → 0,0014 | 0 → 1 (52 ms) | 255,8 → 257,2 KB | 49,4 → 56,5 KB |
| /portafolio 390×844, CPU ×4 | 1252 → 1372 ms | 1252 [1216–1316] → **1372** [1304–1484] ms | 0 → 0 | 4 (419 ms) → 3 (537 ms) | 249,8 → 251,2 KB | 49,4 → 41,8 KB |
| / 1440×900 | 1160 → 1160 ms | 1532 → **1516** ms | 0,0001 → 0,0001 | 0 → 0 | 260,5 → 261,8 KB | 69,3 → 69,3 KB |
| / 390×844, CPU ×4 | 1184 → 1196 ms | 1624 → **1628** ms | 0 → 0 | 3 → 3 | 254,1 → 254,4 KB | 69,3 → 69,3 KB |

**Lectura:**

- El LCP sigue muy por debajo de 2,5 s y el CLS se mantiene en cero o cerca de cero.
- El JS crece 1,4 KB: los filtros y el cálculo de proporciones, sin dependencias nuevas.
- En móvil, el portafolio tarda unos +120 ms en FCP/LCP. Se explica por el HTML más grande (las diapositivas con su ficha, unos +7,7 KB comprimidos en el documento y en la carga RSC) sobre una red de 1,6 Mbps con CPU ×4.
- La Home no tiene regresión.
- Ninguna imagen de proyecto se descarga con prioridad alta: todas son diferidas (`loading="lazy"` de `next/image`). En la carga inicial solo llegan las de las diapositivas adyacentes, por el margen de carga diferida del navegador.
- El único error de consola en ambos casos es la petición bloqueada a Vercel Analytics, que la medición aborta a propósito.

## 16. Matriz responsive

Se revisaron capturas en las siete resoluciones y se probó automáticamente en 375, 390, 768 y 1440. La prueba de desbordamiento recorre 375, 390, 430, 768, 1024, 1440 y 1920 (Chromium) y además 1024 × 768 y 1920 × 1080 en los motores cruzados.

| Resolución | Hero sin imágenes | Índice | Filtros | Carrusel / mockups | Overflow |
|---|---|---|---|---|---|
| 375×667 | ✓ | Lista | ✓ (envuelve en 3 filas) | Teléfono 1:1, título visible al llegar por anclaje | ✓ |
| 390×844 | ✓ | Lista | ✓ | Teléfono 4:5 | ✓ |
| 430×932 | ✓ | Lista | ✓ | Teléfono 4:5 | ✓ |
| 768×1024 | ✓ | 2 columnas | ✓ | Teléfono 16:13 | ✓ |
| 1024×768 | ✓ | 3 columnas en el flujo | ✓ | Teléfono 16:13 | ✓ |
| 1440×900 | ✓ | 3 × 3 bajo DIGITAL | ✓ | Dos columnas, teléfono 1:1 | ✓ |
| 1920×1080 | ✓ | 3 × 3 bajo DIGITAL | ✓ | Dos columnas | ✓ |

El movimiento reducido se cubre en el proyecto `mobile-375` (`reducedMotion: reduce`) y en la prueba específica de la intro. Las vistas 3D quedan estáticas.

## 17. Resultados de accesibilidad

- axe (WCAG 2.0/2.1 A y AA) no encuentra infracciones en ninguna de estas tres pruebas:
  - `/portafolio` completo (4 proyectos de viewport).
  - El carrusel con el filtro «Aplicaciones móviles» activo y una vista 3D abierta.
  - `site.spec` de `/portafolio` y de la Home.
- Los botones primarios por tono tienen texto blanco sobre `#4f46e5`, `#6d28d9`, `#0f6b4a` y `#7a4c9e`, todos por encima de 4,5:1.
- Las imágenes tienen textos alternativos descriptivos de al menos 20 caracteres, y la página 3D es `aria-hidden`: la información completa vive en la ficha textual.
- Teclado: los filtros funcionan con Enter, el carrusel con ←/→ (ignoradas mientras el foco está en los filtros) y las vistas 3D se cierran con Escape. Los estados de foco son visibles.

## 18. Resultados de CI y pruebas locales

Ejecutados en local:

- `npm ci`, `npm run lint` (0 avisos), `npm run typecheck` y `npm run build` (webpack): correctos.
- `npm run test:e2e` (Chromium, 4 proyectos) con las nueve referencias: **461 correctas, 28 omitidas y 1 fallo**. El fallo es `v4-1-motion-visibility › record a short real-motion browser demonstration`, , que necesita `ffmpeg` y falla igual en `main` dentro de este entorno (condición preexistente).
- Firefox y WebKit no se pueden descargar en este entorno (el proxy devuelve 403). Se validan con el flujo de GitHub Actions «Portfolio cross-browser», que se activa por las rutas del portafolio e incluye la nueva suite.

**Cobertura añadida** (`v5b-p2-portfolio.spec.ts`), por proyecto:

- Nueve referencias, cuatro apps, tres sitios, un sistema y un concepto, y ocho capturas con su recurso correcto.
- Filtros (contador, indicadores, teclado y restablecimiento).
- Anclaje a una referencia filtrada.
- Anclaje directo a cada una de las nueve.
- CTA de WhatsApp y enlaces verificados de llevaki.com y Dharma, sin enlaces de Sweets ni de dominios de prueba.
- Teléfono sin deformación y vista 3D.
- Recorrido Home → Portafolio → Home.
- axe con filtro y vista 3D.
- Funcionamiento sin JavaScript.
- Lista cerrada de recursos públicos sin metadatos.

**Pruebas adaptadas:** los recuentos pasan de 3 a 9, los nombres de LlevaKí cambian a LlevaKí App Delivery y Rider, y el texto de la nota de demostración se actualiza. No se eliminó ninguna aserción sin sustituirla.

## 19. Riesgos residuales

1. Sweets by Kate sin dominio por decisión del propietario: no hay enlace externo hasta que se defina.
2. Las capturas de App Delivery y Mouly no muestran la barra de pestañas de la app (§6).
3. La página interior 3D del smartphone tiene texto pequeño. Es decorativa y `aria-hidden`: la ficha completa está al lado.
4. En móvil con red lenta, el portafolio suma unos +120 ms de FCP/LCP (§15).
5. Firefox y WebKit se validan solo en el CI (no se pueden ejecutar en el entorno local).

## 20. Estrategia de reversión

- **Todo el cambio:** revertir el commit de squash del PR. El commit no toca datos, API ni dependencias.
- **Volver a tres referencias:** basta con quitar las entradas de `portfolioProjects`. El carrusel, el índice y la Home se adaptan solos, aunque las pruebas de recuento habría que revertirlas con el commit.
- **Retirar un recurso concreto:** borrar su WebP y su campo `image`. La referencia cae en la variante sin captura.

## 21. Dictamen

**GO, pendiente del CI final.** La implementación cumple el encargo:

- Nueve referencias con cuatro variantes.
- El hero sigue sin capturas.
- Índice y filtros accesibles.
- La Home resume el catálogo.
- No hay regresiones en la Home.
- El LCP queda por debajo de 2,5 s.
- Pruebas ampliadas.

Las confirmaciones del propietario ya están recogidas (§7, §13). Falta que pasen los flujos de CI (Website QA y Portfolio cross-browser) sobre el último commit. El PR queda en Draft y no se fusiona sin la autorización expresa del propietario.
