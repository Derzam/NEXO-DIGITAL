# NDS-SERVICES-HOTFIX-01 — Columna única del alcance en las páginas de servicio

## 1. Hallazgo

En el PR #35 (NEXO-SERVICES-CONSOLIDATION-01), Codex marcó un hallazgo P2 en `src/styles/interiors.css`.

- Antes, el breakpoint `@media (max-width: 560px)` tenía una regla combinada: `.interior-service-list, .interior-scope-grid { grid-template-columns: 1fr; }`.
- Al retirar el catálogo se borró la regla entera, en lugar de quitar solo el selector `.interior-service-list`.
- Las nueve páginas `/servicios/[slug]` siguen usando `.interior-scope-grid` para «¿Qué podemos incluir?» y «Tu proyecto incluye».
- Hasta 560 px volvían a mostrar las dos columnas de escritorio (`1.1fr 0.9fr`, separación de 40 px). Los títulos y las listas quedaban comprimidos.

## 2. Corrección

Se restaura en el mismo breakpoint la regla exacta que existía antes del PR #35:

```css
.interior-scope-grid { grid-template-columns: 1fr; }
```

Es la única línea de CSS que cambia. No hay ningún otro cambio visual.

## 3. Prueba de regresión

`tests/e2e/services-hotfix-01.spec.ts` recorre las nueve páginas de servicio a 375, 390, 430, 560 y 1440 px. Se ejecuta una sola vez, en el proyecto `desktop-1440`, y crea un contexto por ancho (móvil táctil hasta 560 px).

- **Hasta 560 px:**
  - una sola pista de grid;
  - «Tu proyecto incluye» empieza debajo del primer bloque, alineado con él;
  - los dos bloques ocupan todo el ancho;
  - no hay desbordamiento horizontal.
- **A 1440 px:**
  - dos pistas;
  - los bloques quedan lado a lado;
  - no hay desbordamiento horizontal.

Resultados locales en Chromium, con build de producción:

| Build | 375 | 390 | 430 | 560 | 1440 |
| --- | --- | --- | --- | --- | --- |
| `main` (bf407ee) sin la corrección | falla | falla | falla | falla | pasa |
| Con la corrección | pasa | pasa | pasa | pasa | pasa |

Sin la corrección falla con «landing-pages @ 375px: una sola pista». Las specs relacionadas también pasan: interiores, sitio, SEO, consolidación y móvil 375, con 136 pruebas.

## 4. Evidencias

En `docs/evidence/nds-services-hotfix-01/` está la sección de alcance de `/servicios/sistemas-web` a 390 y 560 px, antes y después.
