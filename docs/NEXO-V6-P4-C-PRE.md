# NEXO-V6-P4-C-PRE · Nexo Digital City

**Recomendación.** Aprobar la dirección **C · Ecosistema modular**. Sus seis distritos se distinguen por la forma de los edificios y convergen en el núcleo NEXO. La separación entre volúmenes hace legible el mapa móvil y permite producirlo con SVG y CSS, con un coste previsible y sin JavaScript adicional para seleccionar un sector.

Esta entrega contiene tres láminas de dirección artística. Cada una presenta escritorio a la izquierda y móvil a la derecha, con **Delivery y logística** seleccionado para comparar el mismo estado. Las láminas son bocetos visuales y sus PNG son material de revisión. Los controles, los textos y el arte final de la aplicación se producirían después de aprobar una dirección.

## Propuestas visuales

| Dirección | Escritorio | Móvil | Decisión que plantea |
| --- | --- | --- | --- |
| **A · Maqueta arquitectónica premium** | Vista isométrica sobre una base de piedra y metal. Un panel lateral presenta el sector activo y un selector horizontal conecta con los seis distritos. | Maqueta compacta, seis controles en dos columnas y el detalle en el flujo normal de la página. | La luz de estudio, el vidrio ahumado y la escala de la maqueta dan carácter. Los materiales, vehículos y jardines pequeños requieren una versión móvil de menor detalle para conservar la legibilidad. |
| **B · Ciudad tecnológica nocturna cinematográfica** | Plano panorámico de una ciudad continua. La cubierta del almacén activo recibe luz selectiva y una guía visual lo conecta con el núcleo. Selector y detalle ocupan una franja inferior. | Encuadre más alto con los seis distritos, controles en dos columnas y detalle debajo del mapa. | Es la dirección más atmosférica. Exige un encuadre móvil propio, medios tonos que separen los edificios en sombra y más cuidado al alinear los realces con la imagen. |
| **C · Ecosistema digital minimalista con arquitectura modular** | Índice editorial con el detalle del distrito seleccionado, junto a un plano axonométrico de seis módulos. Cada ruta y edificio se identifica con claridad. | Diagrama completo, controles amplios en dos columnas y detalle comercial debajo. El dibujo mantiene sus seis formas sin precisar rótulos diminutos. | La topología se entiende a primera vista. Los materiales de A pueden orientar el acabado de C con biseles, bordes de vidrio y sombras de contacto discretas. |

- [A · Maqueta arquitectónica, escritorio y móvil](evidence/nexo-v6-p4-c-pre/a-maqueta-arquitectonica.png)
- [B · Ciudad nocturna, escritorio y móvil](evidence/nexo-v6-p4-c-pre/b-ciudad-nocturna.png)
- [C · Ecosistema modular, escritorio y móvil](evidence/nexo-v6-p4-c-pre/c-arquitectura-modular.png)

En las tres direcciones, el núcleo es un pabellón bajo de Nexo Digital Studio y las seis rutas convergen en él. La selección se reconoce por un contorno preciso del distrito, una ruta continua más gruesa y el control marcado. La paleta combina `#070C17`, `#0D1524` y `#121F33` para fondo y superficies, `#2164E8` y `#357DF4` para énfasis, `#77CFFF` para ruta y foco, y `#F0F5FF` para texto. Reservar las luces para las aristas y ventanas que ayuden a entender el volumen.

## Datos y vínculos

En la base `025603873b8c9dec74960056d36a2b818109a68e`, `V6Material` contiene el bloque `id="soluciones"` después de Proyectos destacados. Renderiza `industries` en el orden del catálogo y enlaza cada fila a `/soluciones`. `V6Page` usa `V6Material` tanto en la Home como en `/v6`. El futuro cambio debe acotarse a la Home y mantener la implementación de referencia de `/v6`. La sección puede conservar la nota actual sobre el alcance comercial. [Bloque actual](../src/components/v6/v6-sections.tsx#L375) · [Composición compartida](../src/components/v6/v6-page.tsx#L52) · [Catálogo](../src/lib/content.ts#L117) · [Destino comercial](../src/app/soluciones/page.tsx)

La capa visual añadirá una clave estable para cada distrito, su figura y su ruta al núcleo. El título y el texto se leerán de `industries`.

| Distrito | Silueta arquitectónica | Texto comercial de `industries` |
| --- | --- | --- |
| Restaurantes y comercios | Mercado acristalado con marquesina rayada | Catálogos digitales, pedidos, inventario y presencia web. |
| Taxis y flotas | Terminal lineal con bahías cubiertas | Aplicaciones de reservas, gestión operativa y experiencias móviles. |
| Delivery y logística | Nave de carga con cubierta de dientes de sierra y muelles | Soluciones para pedidos, seguimiento y coordinación de operaciones. |
| Profesionales | Estudio bajo alrededor de un patio | Sitios, agendas, formularios e integración con canales de contacto. |
| Equipos empresariales | Dos torres escalonadas con base común | Herramientas internas, reportes, integraciones y automatizaciones. |
| Emprendedores | Taller de volúmenes modulares apilados | Validación de ideas, productos mínimos viables y plataformas escalables. |

El enlace de cada detalle llevará a `/soluciones` en la misma pestaña. El ancla de entrada seguirá siendo `/#soluciones`. En la interfaz real, usar una flecha horizontal para el enlace interno y «Profesionales» como etiqueta corta del selector que las láminas ilustran como «Servicios». El nombre completo del distrito debe estar disponible para tecnologías de asistencia.

## Interacción y accesibilidad

- **Estado inicial.** Seleccionar Restaurantes y comercios por ser el primero del catálogo. Siempre hay un detalle visible, con el nombre completo, la descripción y «Ver soluciones». La lámina muestra otro distrito para ilustrar el cambio de estado.
- **Ratón y tacto.** Activar los controles de texto con clic o toque. El cambio ilumina el edificio correspondiente, refuerza la ruta al núcleo y actualiza el detalle en el mismo sitio. Evaluar áreas de toque sobre el mapa solo como acceso adicional al mismo control. En móvil, mantener los seis controles a la vista, con objetivos de al menos 44 × 44 px. La página conserva su scroll natural.
- **Teclado.** Usar un grupo de opciones nativo con foco visible. Tab entra en el grupo, las flechas cambian la selección y Tab continúa al vínculo del detalle. El nombre accesible, el estado seleccionado y el contorno de foco hacen que la selección no dependa del color. Dimensionar el área del detalle para evitar saltos de layout al cambiar de sector.
- **Sin JavaScript.** Renderizar en servidor los seis títulos, textos y enlaces. Evaluar `fieldset`, radios nativos y CSS `:checked` / `:has()` para cambiar la selección, el distrito y el detalle. La vista base para navegadores sin el selector avanzado deja disponibles las seis descripciones y sus enlaces. Comprobar con lectores de pantalla que se puede pasar del control al detalle sin perder el foco.
- **Movimiento reducido.** Cambiar el estado visual de inmediato. En el modo habitual, usar una transición local de 160–200 ms sobre la opacidad de la iluminación o del trazo. Cámara fija y foco independiente del realce. La decisión comercial se puede leer incluso si no se muestra la ilustración.
- **Contraste.** `#F0F5FF` sobre `#070C17` da 17,89:1 y sobre `#2164E8` da 4,74:1. Sobre `#357DF4` baja a 3,56:1. Usar este último como acento gráfico y reservar fondos con contraste suficiente para etiquetas pequeñas. Las composiciones finales se probarán con contraste real, zoom y colores forzados.

## Viabilidad y rendimiento previsto

| Alternativa | Producción 2.5D | Presupuesto inicial de transferencia del arte | Riesgo principal |
| --- | --- | ---: | --- |
| A | Un render de la maqueta en AVIF o WebP por breakpoint. Superponer las seis siluetas y las rutas en un SVG ligero. | ≤140 KiB móvil / ≤260 KiB escritorio | La perspectiva del render y los realces deben coincidir en ambas vistas. |
| B | Una imagen nocturna optimizada según tamaño con un SVG de rutas y realce. | ≤180 KiB móvil / ≤320 KiB escritorio | La textura oscura es sensible a la compresión y el recorte móvil puede perder distritos. |
| C | SVG estático con seis grupos, vistas fijas y capas de contraste por distrito. HTML para textos y controles, CSS para selección y movimiento. | ≤55 KiB de SVG comprimido por vista | Demasiados nodos o filtros pueden encarecer el repintado. Limitar el detalle y usar una sombra horneada solo si aporta profundidad visible. |

Estos límites son objetivos de diseño, no mediciones del sitio. Los PNG de las láminas no representan el coste de producción. Para C, limitar a 10 KiB comprimidos el HTML y CSS incremental, con 0 KiB de JavaScript incremental como objetivo. SVG inline viaja con el HTML de la Home, por lo que cuenta en la navegación inicial aun cuando la sección quede debajo del primer pantallazo. Si el detalle ilustrado sobrepasa el presupuesto, exportar una base vectorial o raster optimizada y diferirla, manteniendo una capa pequeña de rutas en el DOM. En A y B usar una sola descarga de imagen adaptada al viewport, con carga diferida, dimensiones reservadas y sin prioridad de precarga.

La cámara es fija, los estados se pueden representar en capas y el mapa responde a seis selecciones discretas. Un segundo motor WebGL añadiría descarga, inicialización y trabajo de GPU sin resolver una necesidad de esta propuesta. Herramientas de modelado 3D sí pueden ayudar a producir referencias o renders estáticos. La versión interactiva debe evitar bucles, listeners de scroll y filtros costosos sobre el mapa entero.

## Plan tras la aprobación visual

1. Fijar el trazado y las seis siluetas de la dirección elegida. Para C, dibujar los dos encuadres y validar primero la lectura a 320, 390, 768, 1024 y 1440 px con el distrito activo y los otros cinco visibles.
2. Preparar una prueba local aislada con datos importados de `industries`. Probar SSR, el estado de selección nativo, el destino de los enlaces y la asociación uno a uno entre sector, edificio y ruta. Revisar foco, orden de lectura y pérdida de CSS o de imágenes.
3. Validar Chromium, Firefox y WebKit, ratón, tacto, teclado, lector de pantalla, movimiento reducido, contraste, zoom al 200 % y colores forzados. Comprobar los seis detalles y el desbordamiento horizontal antes de proponer la integración.
4. Comparar el candidato con el commit base en una compilación de producción. Medir bytes transferidos, LCP y CLS en cinco cargas frías móviles por versión. Objetivos iniciales de diferencia mediana de hasta +100 ms en LCP y +0,01 en CLS. En un perfil móvil limitado, medir el tiempo desde la selección al siguiente pintado con un objetivo de ≤100 ms y comprobar que la ciudad no produzca tareas largas ni afecte la activación diferida del asistente existente.
5. Presentar las evidencias después de la prueba aislada. Cuando se autorice la integración, acotar el reemplazo al bloque `#soluciones` de la Home y verificar que el acceso por ancla y los enlaces comerciales sigan funcionando.

La decisión de esta fase es la dirección visual. La integración y las pruebas de rendimiento corresponden a la fase de implementación.
