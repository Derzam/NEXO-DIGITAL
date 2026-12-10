# NEXO-V6-POSTMERGE-01 · Navegación al portafolio original

Rama `fix/nds-v6-postmerge-01-portfolio-nav`, creada desde `main` (eaba8dd). PR en borrador.

## Problema

En la Home V6, «Portafolio» de la navegación principal llevaba a `#portafolio`, la sección de vista previa («Material») dentro de la propia Home, y no a la página `/portafolio` (V5B).

## Corrección

Solo cambia `src/components/v6/v6-sections.tsx`:

- **Escritorio:** «Portafolio» abre `/portafolio`.
- **Menú móvil:** «Portafolio» aparece una sola vez, en el grupo «Páginas», y abre `/portafolio`. Antes aparecía dos veces: como ancla en «En esta página» y como página.
- **Vista previa en la Home:** la sección «Material» (`#portafolio`) sigue igual, con su enlace «Ver el portafolio completo →» a `/portafolio`.
- **Fallo al volver con Atrás (ya ocurría en `main`):** al ir de la Home a «Servicios» (ancla), luego a «Portafolio» y pulsar Atrás, la URL volvía a `/#servicios` pero la pantalla seguía mostrando el portafolio.
  - Pasaba también saliendo por el pie de página.
  - Causa: los enlaces internos eran anclas nativas, cuyas entradas de historial no pertenecen al router de Next.js, así que el router no restauraba la Home.
  - Arreglo: la navegación de la Home usa `next/link` también para las anclas. Ahora Atrás vuelve a la Home completa.

No se tocó ningún archivo del portafolio V5B: `PortfolioHero`, el carrusel 3D, las imágenes ORVENTI y LlevaKí, sus animaciones y componentes siguen igual.

## Verificación

- **`/portafolio` idéntico a `main`:** capturas de página completa con movimiento reducido, en 1440×900 y 390×844, con 0 píxeles distintos en ambos tamaños.
- **Pruebas de navegación ampliadas, sin perder cobertura:**
  - `nexo-v6-home` comprueba, en escritorio y en móvil:
    - que «Servicios» sigue siendo un ancla dentro de la página;
    - que «Portafolio» tiene `href="/portafolio"` y abre la página V5B con su cabecera y pie, sin restos de la Home;
    - que Atrás devuelve la Home intacta (H1, sin cabecera interior);
    - que «Material» y «Ver el portafolio completo →» siguen en la Home;
    - que ningún enlace de la navegación apunta ya a `#portafolio`.
  - `mobile-375`: el conteo mínimo de enlaces del menú (≥ 12, que contaba «Portafolio» dos veces) se sustituye por la lista exacta de los 11 destinos en orden, con «Portafolio» → `/portafolio`. Es una comprobación más estricta.
- **Suite e2e local en Chromium, 4 proyectos:** 424 pasan. La prueba de vídeo de v4-1 falla solo en local, porque falta ffmpeg.
- `lint`, `typecheck` y `build`: OK.
- **Firefox y WebKit:** los ejecuta el workflow «Portfolio cross-browser» del PR.
