# NEXO-V6-P2-R1 · Exploración de la dirección visual del hero

**Rama:** `feat/nds-v6-p2-home-integration` (PR Draft #27) · **Fecha:** 2026-12-10

**Estado:** exploración. La publicación de P2 queda suspendida hasta elegir una dirección.

**Qué se hizo:** dos propuestas del hero en rutas aisladas y no indexadas, sin enlaces desde el sitio:
- `/v6/r1-a`: A, cinematográfica.
- `/v6/r1-b`: B, tecnológica editorial.

> Actualización: Alex eligió la A el 2026-12-10. Está aplicada a la Home y estas dos rutas se retiraron (ver `docs/NEXO-V6-P2-R1-IMPLEMENTACION.md`).

**Qué no se tocó:**
- la Home `/` ni ninguna otra sección;
- el ratón premium (`nexo-v6-mouse-premium.webp`, sin modificar ni filtrar);
- las dependencias y las fuentes (se usan Manrope y DM Sans, ya cargadas en el layout);
- `main`.

Capturas en `docs/evidence/nexo-v6-p2-r1/`, en 1920×1080, 1440×900, 390×844 y 375×667, junto con la referencia de `/portafolio`.

## 1. Lo que define la identidad del portafolio (V5B-R1)

Inspeccionado en `/portafolio`, `globals.css`, `src/components/portfolio/` y `NexoWordmark`:

| Rasgo | En el portafolio | Cómo lo usan A y B |
| --- | --- | --- |
| Fondo | `#070c17`/`#070e1c` con focos radiales azules y una rejilla de 12 columnas muy tenue | Lo mismo: focos radiales con `#357df4` y la misma rejilla enmascarada |
| Superficies | Ventana `#0d1a2c`/`#14253d` con borde cian translúcido, perspectiva `rotateY(-9deg)` | B monta el ratón en una lámina idéntica: barra con tres puntos, borde cian y la misma perspectiva |
| Tipografía | Manrope 800 monumental en mayúsculas (NEXO/DIGITAL), titulares en Manrope 600 y texto en DM Sans | A: NEXO en Manrope 800 a 26–41 vw. H1 en Manrope 700 (A) u 800 (B). Texto en DM Sans. |
| Color de acento | Palabra en azul eléctrico (DIGITAL) y contorno cian (STUDIO) | «con un clic.» en `#357df4`; contorno cian de NEXO (A, delante del ratón; B, en la base) |
| Logotipo | `NexoWordmark` oficial en la cabecera | El mismo componente y el mismo recurso en la navegación |
| Gradiente de marca | Cian → violeta → magenta del logotipo | Filete bajo el H1 y luz violeta tenue en la base (A) |
| Botones | Píldora con disco (InkButton) | Las mismas píldoras: «Cotizar proyecto» llena y «Explorar servicios» con contorno |
| Etiquetas e índice | Etiqueta en mayúsculas espaciadas, índice numerado en cian | «Nexo Digital Studio / Ecuador», índice 01–04 Web · Software · Apps · IA |

**Paleta:** solo los tokens reales: `#070c17`, `#0d1524`, `#121f33`, `#f0f5ff`, `#c3cfdf`, `#357df4` y `#77cfff`.

**Ajuste de contraste:** el relleno de los botones usa `#2164e8`, el azul que ya rellena en el portafolio. El blanco sobre `#357df4` da 3,9:1 y axe lo marcaba; sobre `#2164e8` da unos 5:1. `#357df4` se reserva para texto grande y luz.

## 2. Propuesta A · cinematográfica

Capturas: `propuesta-a-*.jpg`.

**Composición**
- NEXO monumental en `#f0f5ff`, ocupando todo el ancho detrás.
- El ratón premium delante, cruzando la «O».
- Un gemelo de NEXO en contorno cian se recorta solo sobre el ratón. Es el mismo recurso de capas que el `inkLayer` del portafolio.
- El H1 en primer plano, el índice 01–04 en la base y la navegación con el logotipo oficial.

**Contraste del ratón sin `drop-shadow`**
- Se recorta contra la tipografía clara de NEXO.
- Un foco radial azul (un gradiente, no un filtro) lo separa del fondo.
- Una sombra de suelo, también gradiente, lo asienta.
- Todo se pinta en compositor: no hay filtros que encarezcan el LCP.

**Móvil:** NEXO recortado a la derecha y el ratón superpuesto en el primer tercio. Debajo, el H1, el texto y las dos CTA, todo en el primer viewport de 390×844.

**Encaje con K0–K4:** el ratón ya vive en la «escena» del hero. Bastaría con mover el `[data-v6-stage]` actual a esa caja y `k0Pose` calcularía K0 desde ella, igual que hoy. El recorrido K1–K4, la reversibilidad y el fundido móvil no cambian.

**Relación con el portafolio:** es su gemelo directo. Repite el nombre monumental en capas con un objeto en primer plano, cambiando las capturas por el ratón. Se reconoce como la misma marca sin copiar la página.

## 3. Propuesta B · tecnológica editorial

Capturas: `propuesta-b-*.jpg`.

**Composición**
- Rejilla de dos columnas.
- A la izquierda, el H1 en Manrope 800 de gran tamaño con «con un clic.» en azul, el texto y las CTA.
- A la derecha, el ratón dentro de una lámina elevada, la «ventana» del portafolio con su perspectiva. Lleva la barra «K0 · el primer clic», coordenadas y un chip «Desde aquí: web · software · apps · IA».
- Debajo, un índice horizontal 01–04.
- NEXO en contorno cian, monumental y recortado por la base.

**Contraste del ratón:** se apoya en la superficie elevada `#121f33` con un foco radial `#1c3355`. No usa filtros.

**Móvil:** el título, luego la lámina con el ratón, el texto y las CTA. Todo entra en el primer viewport de 390×844; en 375×667 las CTA quedan bajo el pliegue.

**Encaje con K0–K4:** más delicado. El ratón tendría que «salir» de la lámina al hacer scroll. Hay dos opciones:
- la lámina queda vacía y se queda en el hero;
- se recorta el ratón al marco hasta K1, lo que exige un estado de recorte que hoy no existe.

En ambos casos hay trabajo de movimiento nuevo y riesgo de que se perciba como dos objetos.

**Relación con el portafolio:** comparte superficies, índice y contorno, pero el gesto principal (el nombre monumental como escena) queda en segundo plano.

## 4. Recomendación: A

Razones:
1. **Identidad.** Comparte con el portafolio el rasgo más reconocible: el nombre monumental en capas con un objeto delante. B comparte detalles; A comparte el gesto.
2. **Protagonismo del ratón.** En A es el objeto en escena. En B queda enmarcado como una captura más.
3. **Movimiento aprobado.** A conserva K0–K4 tal como está: la caja del ratón sustituye a la actual. B obliga a inventar una transición nueva de salida de la lámina.
4. **Rendimiento.**
   - A no añade imágenes, fuentes ni filtros; el LCP sigue siendo el ratón.
   - B añade una superficie con perspectiva 3D detrás del LCP. Es barata, pero no aporta nada que A necesite.

**De B conviene llevar a A:**
- el índice numerado (ya incluido en A como franja 01–04);
- la lámina tipo ventana, para el Laboratorio digital, donde encaja de forma natural (§5).

## 5. Cómo se extendería al resto de la Home (tras aprobar la dirección)

Pendiente de autorización:

| Sección | Lenguaje propuesto |
| --- | --- |
| Servicios | Filas numeradas sobre `#070c17`, título en Manrope 600 y flecha en disco al pasar el puntero |
| Laboratorio | La lámina «ventana» de B (`#0d1524`, borde cian, barra) con el trazo en `#77cfff` y las variantes como píldoras |
| Portafolio | Índice 01–03 idéntico al del portafolio y enlace en píldora a `/portafolio` |
| Proceso | Etapas en filas con numeración cian y medidas en superficie `#0d1524` |
| Reseñas | El mismo `ReviewForm` con la piel oscura que ya usan las páginas interiores (`darkReviewFormSkin`) |
| FAQ | `details` con borde `#273a54`, signo cian y foco visible |
| Cierre y pie | NEXO monumental en contorno cian recortado por la base, pie con el logotipo oficial |

**Transiciones entre secciones:** el mismo fondo continuo, con focos radiales que cambian de posición y filetes `#273a54` en lugar de cortes de color.

No cambian las funciones, el SEO, la accesibilidad, el formulario, la seguridad ni el recorrido del ratón validados en P2.

## 6. Verificación de la exploración

- `typecheck`, `lint` y `build`: OK.
- axe WCAG 2.1 AA en 1440 y 390: 0 incidencias en A y en B, tras pasar el relleno de los botones a `#2164e8`.
- Sin errores de consola.
- Rutas `noindex, nofollow`: fuera del sitemap y sin enlaces desde el sitio.
- Las dos rutas de exploración se retirarán al implementar la dirección elegida.
