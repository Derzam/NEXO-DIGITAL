# NEXO-SERVICES-CONSOLIDATION-01 — Una sola presentación de Servicios

Rama `fix/nds-services-consolidation-01`, PR en Draft. No se fusiona sin autorización de Alex. P4-C no se ha iniciado.

## 1. Objetivo

Antes había dos presentaciones generales de Servicios:
- La galería cinematográfica de la Home (`/#servicios`, NEXO-V6-P4-B-R1).
- El catálogo independiente de `/servicios`.

Ahora la galería es la única. Las nueve páginas `/servicios/[slug]` se mantienen igual. No se ha rediseñado nada.

## 2. Cambios

### 2.1 Catálogo antiguo retirado

Se eliminó `src/app/servicios/page.tsx`. Contenía el título «El siguiente paso.», las tarjetas destacadas de Landing pages y Sistemas web, el catálogo general, la guía de decisión, el bloque de referencias y el CTA.

| Elemento | Decisión |
| --- | --- |
| `ProjectShowcase` (`interiors/project-showcase.tsx` y su `.module.css`) | Eliminado. Solo lo usaba `/servicios`; contenía el bloque `#proyectos-referencia`. |
| Estilos `.interior-catalog`, `.interior-feature-grid` y `.interior-service-list` (`src/styles/interiors.css`) | Eliminados. Solo los usaba el catálogo. |
| `ServiceTile` | Se conserva: lo usan las páginas de servicio en «Más conexiones». |
| `ServiceDecisionGuide` | Se conserva: lo usa `/soluciones`. |
| `InteriorShell`, `InteriorIntro`, `InteriorCta` | Se conservan: los usan otras páginas. |
| `PortfolioSolutions` | No se ha tocado. |

### 2.2 Redirección permanente

En `next.config.ts`, `redirects()` redirige `/servicios` → `/#servicios` con `permanent: true`, que responde HTTP 308.

| Petición | Respuesta |
| --- | --- |
| `/servicios` | 308, `Location: /#servicios` |
| `/servicios/` | Next normaliza la barra final (308 → `/servicios`) y después aplica la misma 308. Sin bucles. |
| `/servicios/[slug]` (las nueve) | 200, sin redirección |
| `/servicios/no-existe` | 404, igual que antes |

### 2.3 Navegación unificada

Todos los enlaces generales a Servicios apuntan a `/#servicios`:

| Lugar | Archivo |
| --- | --- |
| Cabecera de las páginas interiores, en escritorio y en el menú móvil | `proposal/header.tsx` |
| Pie de las páginas interiores | `proposal/footer.tsx` |
| Pie de la Home | `v6-sections.tsx` |
| Botón «Explorar servicios» del Hero (solo el `href`) | `v6-sections.tsx` |
| Breadcrumb visible de las páginas de servicio | `interiors/shell.tsx` |
| «Todos los servicios» | `servicios/[slug]/page.tsx` |
| «Explora nuestros servicios» | `blog/page.tsx` |
| «Ver referencias en servicios» del portafolio (solo el `href`; el texto y el diseño no cambian) | `portfolio/projects.ts` |
| Componentes heredados sin uso, por coherencia | `legacy-home.tsx`, `refined-sections.tsx`, `site-header.tsx`, `site-footer.tsx` |

Otros ajustes:
- **Menú móvil de la Home.** «Servicios» aparecía dos veces: en «En esta página» (`#servicios`) y en «Páginas» (`/servicios`). Ahora aparece una sola vez, como sección de la página.
- **Estado activo.** `navigationCurrent` (`src/lib/premium-routes.ts`) trata `/#servicios` como el enlace de la familia `/servicios/*`. En una página de servicio, la cabecera marca «Servicios» con `aria-current="location"`. En el resto de páginas no se marca. La constante compartida es `SERVICES_HREF`.

### 2.4 SEO

- **Sitemap.** Ya no incluye `/servicios`. Quedan 13 URL: `/`, `/soluciones`, `/nosotros`, `/contacto` y las nueve páginas de servicio. Metadatos, canonicals y Open Graph de las nueve páginas sin cambios.
- **Breadcrumb estructurado.** El JSON-LD `BreadcrumbList` de cada servicio pasa de `Inicio → Servicios (/servicios) → servicio` a `Inicio → servicio`. Así no apunta a una URL redirigida, y un fragmento `#servicios` no es una página que Google pueda listar.
- **Breadcrumb visible.** Mantiene «Servicios», que ahora enlaza a `/#servicios`.

### 2.5 Fallo de anclajes en la Home, corregido

Al probar la redirección apareció un fallo previo de Next.js 16.4.6. Se reproduce también en `main`.

- **Cuando el documento se carga con un fragmento** (por ejemplo, al llegar desde `/servicios` a `/#servicios`), el App Router guarda ese fragmento en la URL canónica de la ruta. Cualquier enlace posterior a un anclaje de la misma página lo duplica (`/#servicios#servicios`, `/#laboratorio#servicios`) y, si es el mismo anclaje, no desplaza la página.
- **Con la URL ya en `#servicios`**, el App Router tampoco desplaza si se pulsa otro enlace a `#servicios`, como «Explorar servicios» después de usar el menú.
- **Adelante desde `/portafolio` hacia `/#servicios`** (intermitente, 2 de 3 en escritorio): el navegador restaura el desplazamiento mientras la página anterior, más corta, sigue en pantalla, lo recorta a 0 y la Home queda arriba con la URL en `#servicios`.

Como la redirección hace frecuente llegar con fragmento, se añadió `src/components/v6/in-page-anchors.tsx`:
- Es un componente cliente sin interfaz, montado en la Home y en `/v6`.
- Solo actúa en esos casos y solo con anclajes de la propia página.
- Tras un Atrás/Adelante hacia una URL con fragmento, si la página quedó arriba del todo y la sección está más abajo, la lleva a pantalla sin animación, como haría una carga. Si el navegador restauró otra posición, no la toca.
- Tras una navegación del cliente desde una página desplazada (el «Servicios» del pie de `/portafolio`), WebKit no desplazaba hasta el fragmento y la galería quedaba fuera de pantalla (CI, WebKit escritorio y tableta). Si la sección sigue fuera de pantalla al montarse la Home, la lleva a pantalla sin animación.
- Ninguna de las dos correcciones actúa si la persona ya ha desplazado, tocado o pulsado una tecla.
- Desplaza el navegador hasta la sección, respetando `scroll-margin` y el movimiento reducido.
- Crea la entrada de historial con el estado del router, así que Atrás y Adelante siguen funcionando.
- Cierra el menú `<details>` si el enlace estaba dentro.

El resto de enlaces siguen en manos del App Router. No hay cambios visuales.

### 2.6 Elementos protegidos

Sin cambios:
- Galería cinematográfica R1.
- Hero y ratón K0–K4. Del botón «Explorar servicios» solo cambia el `href`.
- Portafolio y su carrusel.
- Glass Folder Cards.
- NEXO Assistant.
- Digital Lab.
- Diseño de las páginas individuales.
- Soluciones por sector y `PortfolioSolutions`.

## 3. Pruebas

### 3.1 Nueva spec

`tests/e2e/services-consolidation.spec.ts` corre en los 4 proyectos de Chromium y en Firefox y WebKit (escritorio, móvil y tableta). Comprueba:
- `/servicios` responde 308 hacia `/#servicios`, y la barra final no crea bucles.
- Las nueve `/servicios/[slug]` responden 200 sin redirección, y un slug inexistente da 404.
- Al acceder directamente a `/servicios`, la galería queda en pantalla y el ancla se mantiene tras la hidratación. No hay errores de página.
- Tras llegar por la redirección: Laboratorio, Servicios y el mismo anclaje otra vez, sin fragmentos duplicados. Atrás y Adelante funcionan, y después Portafolio y Atrás.
- Home → Servicios desde la navegación de escritorio, el menú móvil (un solo «Servicios») y «Explorar servicios».
- Home → Portafolio → Servicios (cabecera y menú móvil), con Atrás y Adelante.
- En las páginas de servicio: migas, «Todos los servicios», `aria-current="location"` en la cabecera, y ningún estado activo en `/soluciones`.
- Ningún enlace de las páginas públicas apunta a `/servicios`.
- Axe WCAG AA de `#servicios` tras la redirección, en escritorio y en móvil.

### 3.2 Pruebas adaptadas

Cada prueba que esperaba el catálogo antiguo se sustituyó por una comprobación equivalente de la nueva navegación:

| Archivo | Antes | Ahora |
| --- | --- | --- |
| `site.spec.ts` | `/servicios` como página; Servicios → `/servicios`; catálogo con 9 `.service-card`; sitemap de 14 | Rutas sin `/servicios`; Servicios → `/#servicios` en pantalla; la galería con 9 enlaces; sitemap de 13 sin `/servicios` |
| `seo.spec.ts` | `/servicios` con metadatos propios; breadcrumb de 3 niveles; 14 URL | Las 9 páginas y 4 rutas; breadcrumb `Inicio → servicio`; 13 URL |
| `interiors-v4.spec.ts` | «Todos los servicios» y el blog → `/servicios` | → `/#servicios` en pantalla |
| `mobile-375.spec.ts` | Menú con dos «Servicios»; menú interior → `/servicios` | Un solo «Servicios» (`#servicios`); → `/#servicios` en pantalla |
| `nexo-v6-home.spec.ts` | Pie → `/servicios`; recorrido `/ → /servicios → /portafolio` | Pie → `/#servicios`; un solo «Servicios» en el menú; recorrido `/ → /soluciones → /portafolio` con Atrás |
| `nexo-v6-prototype.spec.ts` | Hero → `/servicios`; `/servicios` como página interior | Hero → `/#servicios`; `/servicios/sistemas-web` como página interior; salida de `/v6` por el pie hacia `/soluciones` |
| `v4-motion-experience.spec.ts` | Hero → `/servicios`; revelado en `/servicios` | Hero → `/#servicios`; revelado en `/soluciones` |
| `v4-1-motion-visibility.spec.ts` | Revelado, escalonado, hover y JS desactivado en `/servicios` | Revelado y JS desactivado en `/soluciones`; escalonado y hover en los servicios relacionados de `/servicios/sitios-corporativos`; navegación con Link desde lo alto de la Home (el potenciador solo prepara secciones bajo el pliegue al montarse): «Portafolio» en escritorio, «Soluciones» del menú en móvil y tableta |
| `v5-conversion-foundations.spec.ts` | Guía en `/servicios` y `/soluciones` | Guía en `/soluciones` |
| `v6-showcase.spec.ts` | Bloque `#proyectos-referencia` del catálogo | Bloque retirado; el enlace del portafolio lleva a `/#servicios` |
| `nexo-assistant.spec.ts` | Robot en `/servicios` | `/servicios/sistemas-web`. Antes, tras la redirección, la prueba habría repetido la Home sin avisar. |
| `cross-browser/portfolio-engines.spec.ts` | Pie del portafolio → `/servicios` | → `/#servicios` y Atrás; regresión rápida en `/servicios/sistemas-web` |

Ninguna prueba se ha flexibilizado: se mantienen los mismos límites y comprobaciones de accesibilidad.

### 3.3 Resultados

Ver §5.

## 4. Evidencias

En `docs/evidence/nds-services-consolidation-01/`:

| Captura | Antes (`main`) | Después |
| --- | --- | --- |
| `*-1440-acceso-servicios.webp` | Catálogo «El siguiente paso.» completo | La galería en `/#servicios` tras la 308 |
| `*-390-menu-home.webp` | Menú de la Home con «Servicios» dos veces | Una sola vez |
| `*-1440-servicio-seo-cabecera.webp` | — | Cabecera con «Servicios» activo y migas `Inicio › Servicios › SEO y optimización` |

## 5. Resultados de QA

### 5.1 Local (Chromium, build de producción)

- `tsc --noEmit` y ESLint sin errores; `next build` correcto.
- Suite completa: 684 pasan, 43 omitidas, 5 fallos. Tres eran pruebas de esta rama y se corrigieron:
  - La navegación con Link de `v4-1-motion-visibility` salía por el pie de la Home, con la página ya desplazada; ver §3.2.
  - «Home → Portafolio → Servicios» destapó el fallo de Adelante descrito en §2.5. Tras la corrección: 32 de 32 en 8 repeticiones por proyecto.
- Los otros dos fallos no dependen de esta rama: el vídeo de `v4-1` necesita `ffmpeg`, ausente en la sesión.
- Revalidación de las specs afectadas (consolidación, movimiento v4-1, Home V6, móvil 375 y sitio): 177 pasan y solo falla la prueba del vídeo, por el mismo motivo.

### 5.2 CI

**`ba8f1f6`:**
- Website QA (Chromium) y Firefox: en verde.
- WebKit: falló «navegación del cliente» de `portfolio-engines`. Tras pulsar «Servicios» en el pie de `/portafolio`, en escritorio y tableta la galería quedaba fuera de pantalla. Era un fallo real de navegación y se corrigió en `ca4c8e1` (§2.5).
- En el mismo job, el responsive de `/v6` en escritorio fue intermitente: superó el tiempo en un `page.evaluate` y pasó al reintento.

**`ca4c8e1`, primer intento:**
- Website QA: 689 pasan, 43 omitidas. Firefox: 210 pasan.
- WebKit: 320 pasan y hubo dos problemas:
  - «mouse viajero» de `/v6` falló en tableta en los dos intentos. La clave del ratón estaba vacía porque la prueba leyó la pose de arranque K0 (visible antes de hidratar, R2) antes de que el controlador escribiera `data-v6-key`. Es una carrera de tiempo de la prueba con la hidratación: en esa página no hay fragmento, así que esta rama no interviene, y la misma prueba había pasado en tableta en el job anterior.
  - Colisiones del robot: intermitente en `/` a 5940 px. Pasó al reintento. Es el residual de WebKit por software documentado en P4-B §9.6.

**`ca4c8e1`, una única re-ejecución del job fallido:**
- WebKit: 322 pasan (más 40/40 del Laboratorio ×20), sin fallos ni intermitencias. Firefox: 210 pasan.

No se ha flexibilizado ni ocultado ninguna prueba. Las dos intermitencias de WebKit quedan registradas aquí.
