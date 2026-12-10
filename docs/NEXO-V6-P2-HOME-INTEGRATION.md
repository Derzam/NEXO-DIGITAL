# NEXO-V6-P2 · Integración editorial de la Home

**Rama:** `feat/nds-v6-p2-home-integration`, creada desde `39b1dfc`, que es el HEAD de V6 R2.
**Base:** `main` `9812a73`. **Referencia:** PR #26 (P1/R1/R2), que sigue en Draft y no se fusiona.
**Fecha:** 2026-12-10.

La composición «Beyond the Click» aprobada en `/v6` es ahora la Home pública `/`. No se reconstruyó: `/` y `/v6` renderizan el mismo componente.

Se conservan:
- el hero «Todo comienza con un clic.»;
- el ratón premium y su recorrido K0–K4, que en `/` es idéntico al píxel al de `/v6`;
- el Laboratorio digital con sus 3 variantes;
- servicios, soluciones y portafolio en filas;
- proceso y capacidades, FAQ, cierre, wordmark y pie.

A eso se suman las funciones comerciales y de seguridad de la Home anterior: reseñas con su formulario real, metadatos comerciales indexables y anclajes históricos.

Las rutas interiores, la API, el portafolio V5B-R1, la administración y Supabase no cambian.

**Veredicto: GO condicionado.** Las condiciones son dos: que el CI esté en verde (§11) y la aprobación expresa de Alex antes de fusionar o publicar.

---

## 1. Arquitectura

**`V6Page({ variant })`** (`src/components/v6/v6-page.tsx`) es la composición única.
- `variant="home"` la usa `/`, que es indexable y lleva metadatos comerciales.
- `variant="prototype"` la usa `/v6`, que sigue `noindex, nofollow` y fuera del sitemap.
- Solo cambian las etiquetas: el nombre de la navegación («Secciones de la página» o «Secciones del prototipo»), el grupo «Páginas» del menú móvil y la línea final del pie.

**Renderizado en servidor** (`force-dynamic`)
- Las reseñas publicadas se leen en cada petición con `loadPublishedReviews()`, sin cambios.
- El `<img>` del ratón llega en el HTML y el script de arranque de R2 (`k0.ts`) lo coloca en K0 antes de hidratar.
- La cuenta de K0 es la misma (`k0Pose`) y la imagen es una sola.

**Cabecera y pie globales**
- `src/lib/editorial-routes.ts` centraliza las rutas editoriales (`/` y `/v6`). En ellas `ProposalHeader` y `ProposalFooter` devuelven `null`.
- El resto del sitio conserva la cabecera y el pie oscuros.
- No hay cabeceras ni pies duplicados: hay uno por ruta.

**Reseñas**
- Una sección propia, `#resenas`, situada después de Material y Proceso. Así no altera el plan K0–K4, que termina antes de Material.
- `ReviewForm` acepta una «piel» de presentación (`ReviewFormSkin`). La lógica, la API, Turnstile, el honeypot y la moderación son los mismos, y no existe una segunda API.

**Movimiento**
- Todas las secciones V6 llevan `data-motion="off"`, así que `MotionEnhancer` no actúa en la Home. Los revelados V6 siguen separados.
- No se añade ninguna capa global de animación.

**Limpieza al salir.** El controlador del ratón y el Laboratorio liberan sus listeners, observers, animaciones y la hoja adoptada al desmontar, como en R2. El nuevo re-anclaje de fragmento también se limpia (§6).

**Rollback inmediato.** `LegacyHome` (`src/components/proposal/legacy-home.tsx`) conserva la Home anterior sin usarla (§13).

**CSP.** Hoy el sitio no define `Content-Security-Policy`: no aparece en `middleware.ts` ni en `next.config`. Si se añade, el `<script>` de arranque en línea necesitará:
- un `nonce` por petición, el mismo mecanismo que exigen los scripts en línea de Next; o
- un hash `sha256-…` de su contenido. El contenido es determinista por build: depende de `k0Pose.toString()` y de la proporción del recurso, así que el hash se recalcula al cambiar `k0.ts`.

Mientras no exista una CSP no se necesita nada. El script no lee datos del usuario ni usa `eval`.

## 2. Archivos

Diferencia frente a `39b1dfc`: 26 archivos, sin contar la evidencia.

| Archivo | Cambio |
| --- | --- |
| `src/app/page.tsx` | Renderiza `<V6Page variant="home" />`. Mismos `pageMetadata("/", …)` y `force-dynamic`. Viewport `#EFE9DD`, light. |
| `src/app/v6/page.tsx` | Renderiza `<V6Page variant="prototype" />`. Conserva `noindex/nofollow`. |
| `src/components/v6/v6-page.tsx` | **Nuevo.** Composición compartida: fuentes editoriales, preload, noscript, boot de K0, secciones y controlador. |
| `src/components/v6/v6-sections.tsx` | IDs históricos, grupos de menú, `V6Reviews`, FAQ propia y pie con todos los destinos. |
| `src/components/v6/review-form-skin.ts` | **Nuevo.** Piel editorial del formulario. |
| `src/components/v6/v6.module.css` | Estilos encapsulados del formulario, de las reseñas publicadas y de los grupos de menú. Panel de menú desplazable. |
| `src/components/v6/digital-lab.tsx` | Re-anclaje del fragmento tras hidratar (§6). Sin cambios visuales. |
| `src/components/proposal/review-form.tsx` | Clases movidas a `darkReviewFormSkin`, idénticas a las anteriores. Prop `skin`. Comportamiento intacto. |
| `src/components/proposal/customer-reviews.tsx` | Usa `reviewSubmissionEnabled()`. |
| `src/components/proposal/header.tsx`, `footer.tsx` | Usan `isEditorialRoute()`. |
| `src/components/proposal/legacy-home.tsx` | **Nuevo.** Home anterior, para rollback. |
| `src/lib/editorial-routes.ts`, `src/lib/review-config.ts` | **Nuevos.** Rutas editoriales y bandera de envío de reseñas, ahora compartida. |
| `src/lib/faq.ts` | Solo el comentario. |
| `tests/e2e/nexo-v6-home.spec.ts` | **Nueva** spec de la Home: 24 casos por proyecto. |
| `tests/e2e/*.spec.ts` (7 archivos) | Adaptaciones documentadas en §8. |
| `playwright.config.ts`, `playwright.browsers.config.ts`, `.github/workflows/portfolio-cross-browser.yml` | La spec de Home se ejecuta en 375 y en Firefox/WebKit. El flujo se dispara también con `src/app/page.tsx` y `review-form.tsx`. |
| `docs/evidence/nexo-v6-p2/` | Capturas y métricas. |

No se tocan:
- `src/app/api/**`, `src/app/admin/**`, `src/lib/review-store.ts` ni Supabase;
- `src/components/portfolio/**` ni `/portafolio`;
- el recurso `nexo-v6-mouse-premium.webp`;
- las fuentes globales (DM Sans y Manrope);
- `package.json` y el lockfile.

## 3. Diferencias frente al prototipo `/v6` R2

| Aspecto | `/v6` R2 | P2, igual en `/` y `/v6` |
| --- | --- | --- |
| Secciones | inicio, servicios, laboratorio, material, proceso, preguntas, contacto | Los mismos bloques. Las secciones llevan los IDs históricos (`#portafolio`, `#metodologia`, `#conversemos`) y los IDs del prototipo pasan al primer bloque de cada sección (`#material`, `#proceso`, `#contacto`). Se añade `#soluciones` al bloque de sectores. |
| Reseñas | Solo lectura (`#resenas-v6`, dentro de «Preguntas y reseñas»), sin formulario | Sección propia `#resenas` con `ReviewForm` real y las reseñas publicadas. |
| FAQ | `#preguntas`, compartida con las reseñas | `#preguntas` solo con las 5 preguntas y el encabezado «Antes de empezar.». |
| Navegación | Anclas del prototipo | Servicios, Laboratorio, Portafolio, Proceso, Contacto. En móvil se añaden los grupos «En esta página» y «Páginas» (Servicios, Soluciones, Portafolio, Nosotros, Blog, Contacto). El panel se desplaza si no cabe. |
| Pie | Enlaces del prototipo | Los mismos destinos que el pie interior, Blog incluido. La última línea dice «Ecuador · Atención online» en `/` y «Prototipo V6 · vista previa no indexada» en `/v6`. |
| Ratón, Laboratorio, tipografía, paleta, wordmark | — | **Sin cambios.** |

## 4. Funciones conservadas de la Home anterior

| Función | Dónde está ahora | Prueba |
| --- | --- | --- |
| H1 único y comercial | «Todo comienza con un clic.» | `site.spec` (bucle de rutas), `nexo-v6-home` SEO |
| Cotizar por WhatsApp | Hero, nav, menú y cierre: `wa.me/593984447960`, `_blank` y `noopener` | `site.spec` (reglas `wa.me`) |
| Explorar servicios | Hero → `/servicios` | `site.spec` «service discovery», `v4-motion-experience` |
| 9 servicios con su página | Filas de `#servicios` | `home-proposal` |
| Soluciones | `#soluciones` → `/soluciones` | `home-refinement` |
| Portafolio honesto | `#portafolio` → «Ver el portafolio completo →» | `home-proposal` |
| Metodología | Proceso en filas. La versión interactiva sigue en `/nosotros`. | `site.spec` «premium methodology» |
| Reseñas, formulario y moderación | `#resenas` | `v10-reviews`, `v3-admin-*`, `nexo-v6-home` |
| FAQ (5) | `#preguntas` | `home-proposal`, `nexo-v6-home` |
| Contacto | Cierre `#conversemos`/`#contacto` → `/contacto` | `nexo-v6-prototype` |
| Salto al contenido | `#contenido`, sin cambios | `site.spec` |
| Analytics | Una carga | `site.spec` |

## 5. Reseñas

Funcionan igual que antes:
- **Lectura.** `loadPublishedReviews()` se ejecuta en servidor en cada petición (`force-dynamic`). Solo muestra reseñas `published` con consentimiento, bajo RLS y sin caché compartida. El marcado es `figure > blockquote + figcaption > strong`, que es lo que comprueban los tests de seguridad de administración.
- **Formulario.** Es el mismo `ReviewForm`:
  - calificación de 1 a 5 obligatoria;
  - nombre de 2 a 90 caracteres;
  - comentario de 20 a 700;
  - consentimiento de tratamiento obligatorio y de publicación opcional;
  - honeypot `website`;
  - Turnstile cuando hay clave;
  - envío a `/api/reviews`, mensajes de éxito y error, y moderación antes de publicar.
- **Deshabilitado** si `REVIEWS_SUBMISSION_ENABLED !== "true"` o si falta `NEXT_PUBLIC_REVIEWS_TURNSTILE_SITE_KEY`. Muestra el aviso con el enlace a WhatsApp y nada se puede enviar. La API responde 503 (`v10-reviews`).
- **Presentación.** Lo único que cambia es la piel editorial: papel, tinta, Courier Prime, radio 0, el botón rectangular de V6 y Turnstile en tema claro.

**Limitación.** El estado habilitado no se puede probar en CI sin una clave real de Turnstile en el build. La spec verifica en el DOM:
- el estado deshabilitado;
- las restricciones (`required`, `minlength`, `maxlength`, consentimiento obligatorio, publicación opcional y 5 radios);
- el honeypot fuera del orden de tabulación;
- axe sobre la sección;
- y, aparte, el cierre de la API.

No se introducen datos reales.

## 6. Navegación y anclajes

**Inventario de enlaces a fragmentos de `/`:**
- nav editorial y menú: `#servicios`, `#laboratorio`, `#portafolio`, `#metodologia`, `#conversemos`;
- pie, en la Home y en interiores: `/#resenas`;
- históricos externos que se conservan: `#soluciones` y `#preguntas`;
- compatibilidad con el prototipo: `#material`, `#proceso`, `#contacto`.

Todos existen una sola vez y son visibles. La spec no encuentra IDs duplicados.

**Corrección.** Al abrir `/#resenas` o `/#preguntas`, el navegador desplazaba con el Laboratorio en su versión sin JavaScript, que tiene las 3 variantes y es unos 490 px más alto. Tras hidratar, el destino quedaba unos 420 px por encima de la pantalla.

Ahora el Laboratorio vuelve a anclar el destino en tres momentos: tras hidratar, al terminar las fuentes y en `load`. Se detiene ante cualquier intención del usuario (rueda, toque, tecla o puntero) y a los 4 s. Resultado en 1440: `#resenas` 65 px, `#preguntas` 55 px, `#portafolio` 59 px, `#metodologia` 70 px desde arriba. En `/v6` pasaba lo mismo y queda corregido igual.

**Navegación cliente.** `/` → `/servicios` → `/portafolio` → Atrás → Atrás:
- la cabecera y el pie oscuros aparecen y desaparecen sin duplicarse;
- el ratón no persiste fuera de `/`;
- no hay menús abiertos al volver;
- el H1 es correcto;
- no hay errores de consola ni de hidratación.

El fondo de `body` es el de siempre y V6 pinta su propio papel, así que no hay saltos de tema.

**Menú móvil.** Es `details` nativo: funciona sin JavaScript, se cierra al elegir un enlace y con Escape. Tiene 12 enlaces, todos de 44 px o más.

## 7. SEO

| Señal | Home P2 |
| --- | --- |
| `title` | «Páginas web y software a medida en Ecuador \| Nexo Digital Studio», igual que antes |
| `description`, canonical `/`, Open Graph, Twitter y la imagen OG `nexo-threshold.webp` | Iguales (`pageMetadata`) |
| `robots` | `index, follow` (en Preview de Vercel, `noindex` como siempre) |
| Organization JSON-LD, 2 verificaciones de Google y Analytics | Desde el layout, sin cambios |
| H1 | Uno solo: «Todo comienza con un clic.» |
| La palabra «prototipo» | No aparece en el `<head>` ni en el contenido de `/` (comprobado por test) |
| Sitemap y robots | Sin cambios: 14 URLs y `/v6` fuera |
| `noindex` existentes | `/portafolio`, `/blog` y `/v6` se conservan |

## 8. Adaptaciones de pruebas

Criterio:
- se conserva la **intención** de cada caso;
- los casos que dependían del diseño anterior se reescriben sobre su equivalente V6 o sobre la ruta interior que conserva esa función;
- no se eliminó ni se omitió ningún caso por fallar.

**`home-proposal.spec.ts`**

| Caso | Tipo | Antes | Después |
| --- | --- | --- | --- |
| Resolución de la imagen | diseño previo | `.cinematic-scene img` de 1600 px | Recurso premium único de 1000×576 |
| Hero en 390 | diseño previo | Sección `[data-proposal]` | `#inicio`: CTAs en el primer viewport y sin desborde |
| Familias de servicios | diseño previo | Tabs | 9 enlaces a `/servicios/*`, teclado y axe |
| FAQ | funcional/a11y | `button[aria-expanded]` | `details/summary`: `open`, Tab y Enter |
| Portafolio honesto | funcional | Texto y enlace previos | Texto honesto V6 y «Ver el portafolio completo →» → `/portafolio` |

**`home-refinement.spec.ts`** (diseño previo)
- Antes: vistas previas `[data-ui]` y tablist de soluciones.
- Ahora: fila de servicio → `/servicios/sitios-corporativos`, filas de sectores → `/soluciones` por puntero y teclado, nota honesta del estudio conceptual y axe.

**`v4-motion-experience.spec.ts`**
- Hero: el H1 V6 y la navegación a `#servicios`, por nav o por menú.
- Revelado de `MotionEnhancer`: se mide en `/servicios`, porque la Home ya no lo usa.
- Movimiento reducido en `/`: incluye las letras del wordmark sin animación.
- Sin JavaScript: el H1 y el encabezado de servicios V6.
- El bucle de desbordes y axe de `/` no cambia.

**`mobile-375.spec.ts`** se divide en dos casos, con la misma geometría:
- el hero de la Home con el menú editorial;
- el menú tipo hoja de la cabecera global en `/nosotros`.

**`site.spec.ts`**
- «main navigation»: el recorrido empieza en `/contacto`. Al llegar a «Inicio», comprueba que el menú editorial está cerrado.
- «premium methodology»: pasa a `/nosotros`, donde vive el componente. La comprobación de movimiento reducido de `/` usa el wordmark.
- El resto no cambia: bucle de rutas, SEO, enlaces, `wa.me`, axe, consola, rendimiento (`jsBytes` < 350 000), robots y sitemap.

**`v4-1-motion-visibility.spec.ts`**
- Fotogramas del hero: ahora la animación `v6Rise` de las letras (traslación ≥ 30 px, intermedia y 0), con el clic en «Explorar servicios».
- Revelado, stagger, hover y movimiento reducido dinámico de `MotionEnhancer`: pasan a `/servicios`. El stagger se mide con una ventana de 1440×400, para que el catálogo quede bajo el pliegue.
- Hover: elevación de −6 px de `.service-card`. Las aserciones de borde y sombra eran de `.proposal-grid-card`, que solo existía en la Home anterior.
- Sin JavaScript: `data-motion="off"` se trata como marca de exclusión, no como estado.
- Vídeo: el wordmark V6 y el hover en `/servicios`.

**`nexo-v6-prototype.spec.ts`**
- Estructura con los IDs nuevos. Los IDs del prototipo existen una vez y son visibles.
- La zona de Material se mide con `[data-v6-section='material']`.
- «Integridad»: `/` ahora es editorial.
- **Wordmark (el flaky de WebKit):** la medición espera a que terminen las animaciones (`getAnimations({subtree:true})` y `finished`).
  - Con esa espera se vio que la aserción antigua (`bottom` de las letras > `bottom` del hero) solo se cumplía a mitad de la animación. En reposo, las cajas de las letras terminan justo en el marco (1080 vs 1080).
  - La aserción ahora comprueba el recorte real: las letras llegan al borde, su línea de texto lo rebasa en más de 4 px y el hero recorta (`overflow: clip`).
  - Es determinista y no es más débil: falla si se quita el recorte o si las letras suben.

**`nexo-v6-home.spec.ts`** (nueva) cubre:
- SEO indexable y la ausencia de «prototipo»;
- anclajes y duplicados;
- aterrizaje en `/#resenas`, `/#preguntas`, `/#portafolio` y `/#metodologia`;
- formulario deshabilitado y sus restricciones;
- FAQ por teclado y foco visible;
- navegación editorial, menú móvil y pie;
- navegación cliente con Atrás;
- ratón único en el HTML;
- movimiento reducido;
- sin JavaScript;
- axe de la página completa.

**Sin cambios y en verde:** `v10-reviews`, `v3-admin-*`, `seo`, `interiors-v4`, `v5-conversion-foundations`, `v5b-portfolio`, `v6-showcase`, `v7-contact`, `preflight-*`.

## 9. Capturas

Todas en `docs/evidence/nexo-v6-p2/`, en JPEG con calidad 72 y escala 1.

**`home/`**: matriz en 375×667, 390×844, 430×932, 768×1024, 1024×768, 1440×900 y 1920×1080 con:
- `00-full`: página completa, tras recorrerla para que todo esté revelado;
- `01-hero-k0` y `02-mouse-scroll`;
- `03-lab-web`, `-software` y `-automatizacion`;
- `04-services`, `05-solutions` y `06-portfolio`;
- `07-reviews-form`, `08-faq`, `09-close` y `10-footer`;
- `11-menu`, por debajo de 900 px.

**`compare/`**: página completa en los 7 tamaños de:
- la Home actual de producción (`main-home-*`, build de `main` `9812a73`);
- `/v6` R2 (`r2-v6-*`, build de `39b1dfc`).

Hasta Material, la Home P2 coincide con `/v6` R2. Las diferencias empiezan a partir de Reseñas.

## 10. Métricas antes y después

Mismo método que R2:
- builds de producción y Chromium;
- red de 1,6 Mbps de bajada y 150 ms de latencia, sin caché;
- 5 muestras por configuración y Vercel Analytics bloqueado.

Los JSON están en `docs/evidence/nexo-v6-p2/metrics/`. Valores en medianas.

| Configuración | Home actual (`main`) | `/v6` R2 | **Home P2** |
| --- | --- | --- | --- |
| LCP 1440×900 | 2716 ms | 2216 ms | **2248 ms** |
| LCP 1920×1080 | 2720 ms | 2208 ms | **2252 ms** |
| LCP 1024×768 | 2716 ms | 2204 ms | **2232 ms** |
| LCP 390×844, CPU ×4 | 2836 ms | 1192 ms | **1144 ms** |
| CLS máximo | 0,0003 | 0,0083 | **0,0058** |
| Elemento LCP en escritorio | imagen del hero | ratón | ratón |
| JS transferido (1440) | 275 KB | 250 KB | **261 KB** |
| Total transferido (1440) | 538 KB | 485 KB | **498 KB** |
| Tareas largas en móvil con CPU ×4 | 411 ms | 217 ms | **309 ms** |

**Recorrido del ratón en 1440:** 233 px horizontales en los primeros 700 px de scroll, el mismo que en `/v6` (K0 y K700 idénticos al píxel). La imagen sigue siendo una (48,7 KB transferidos) y se descarga una sola vez.

**Coste del formulario frente a R2:**
- +10,8 KB de JS comprimido (Input, Textarea, Button e iconos) y +0,8 KB de CSS;
- el WebP termina de llegar unos 35 ms más tarde por ancho de banda compartido, y el LCP de escritorio sube +32 ms;
- en móvil la hidratación pesa unos 90 ms más de tareas largas, aunque el LCP no empeora.

**Frente a la Home actual:**
- el LCP baja unos 470 ms en escritorio y 1,7 s en móvil;
- se transfieren 40 KB menos y 14 KB menos de JS.

Recuperar los 32 ms exige decisiones que necesitan aprobación: quitar el preload de DM Sans y Manrope en `/` (61 KB, fuentes globales) o cargar el formulario de forma diferida.

## 11. Chromium, Firefox y WebKit

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | OK |
| `npm run typecheck` | OK |
| `npm run build` | OK |
| e2e Chromium local (4 proyectos, 446 casos) | 418 en verde y 24 omitidos por diseño |

Fallos de la primera corrida y su estado:
- **3 corregidos y verificados:** los 2 del recorrido de navegación que termina en la Home editorial y el wordmark (§8).
- **El vídeo:** falla solo en local porque falta ffmpeg. En CI pasa.

Firefox y WebKit se ejecutan en el flujo «Portfolio cross-browser», que ahora incluye `nexo-v6-home.spec.ts`. Resultados de CI: pendiente (se completa en el PR).

## 12. Riesgos residuales

1. **Formulario habilitado sin prueba e2e** (§5). Se recomienda probarlo en una Preview con la clave de Turnstile antes de activar `REVIEWS_SUBMISSION_ENABLED` en producción.
2. **+32 ms de LCP en escritorio frente a R2** por el formulario. Sigue por debajo de 2,5 s y bastante mejor que la Home actual.
3. **Re-anclaje del fragmento.** Mueve el scroll como mucho durante 4 s tras la carga y solo si no hubo intención del usuario. Un usuario que desplace con la barra de scroll sin rueda ni teclado podría ver un salto, pero es poco probable dentro de esa ventana.
4. **CSP futura.** El script de arranque necesitará nonce o hash (§1).
5. **Etiquetas duplicadas en el menú móvil** («Servicios», «Portafolio» y «Contacto» como ancla y como página). Están separadas por los grupos visibles «En esta página» y «Páginas», y axe no reporta nada.
6. **`/v6` sigue publicado** como referencia `noindex`. Se puede retirar cuando la Home se apruebe.

## 13. Publicación y rollback

**Publicación**, solo con aprobación expresa de Alex:
1. Revisar la Preview de Vercel del PR.
2. Confirmar el CI en verde en Chromium, Firefox y WebKit.
3. Fusionar el PR de P2 con squash.
4. Vercel despliega `main`.

PR #26 queda como referencia: no se fusiona. Al aprobarse P2, se puede cerrar con la aprobación de Alex.

**Rollback**, de más rápido a más limpio:
- **Revertir el commit squash de P2 en `main`.** Es un único `git revert`. Vuelven la Home V5 y `/v6` tal como estaba en R2.
- **Rollback mínimo sin revertir:**
  - en `src/app/page.tsx`, renderizar `<LegacyHome />` en lugar de `<V6Page variant="home" />` y quitar el `viewport` editorial;
  - en `src/lib/editorial-routes.ts`, quitar `"/"`.
  - Vuelven la cabecera, el pie y la Home anteriores. Las reseñas siguen funcionando, porque `CustomerReviews` no cambió.
- **En Vercel:** «Promote» del despliegue de producción anterior, para una vuelta inmediata sin build.

## 14. Veredicto

**GO condicionado.** La Home editorial:
- conserva las funciones comerciales y de seguridad;
- es indexable con sus metadatos;
- mantiene el ratón, el Laboratorio y la identidad aprobados sin cambios;
- mejora el LCP frente a la Home actual en todos los tamaños.

Las condiciones son dos:
1. CI completo en verde: Website QA y Portfolio cross-browser con Firefox y WebKit.
2. Aprobación expresa del propietario antes de fusionar o publicar.

No se ha fusionado ni desplegado nada.
