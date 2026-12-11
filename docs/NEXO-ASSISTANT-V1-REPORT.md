# NEXO-ASSISTANT-V1 · Asistente visual 3D para WhatsApp

Rama `feat/nds-nexo-assistant-v1` (desde `main` `ac312db`). PR en borrador: no se fusiona ni se publica sin la autorización expresa del propietario.

## 1. Resumen

Un robot 3D fijo abajo a la derecha invita a cotizar por WhatsApp. Al pulsarlo se abre un panel «Hola, soy Nexo.» con cinco tipos de proyecto. Cada uno abre WhatsApp con su mensaje predefinido. También hay un botón general «Hablar por WhatsApp».

- Aparece en todas las páginas públicas (`/`, `/servicios`, `/portafolio`, `/contacto`, …) y no en `/admin`.
- Vive fuera de `<main>` y fuera del hero. No toca la lógica del ratón premium ni el layout.
- No modifica API, autenticación ni base de datos.

## 2. Origen del componente

- Base: **«Companion Robot»** de 21st.dev (MotionUI Kit, @clevision), https://21st.dev/@clevision/components/companion-robot (id 51032). Es el mismo código que llegó en el brief.
- Copiado en `src/components/shadcn/companion-robot.tsx`, que es el alias `ui` de `components.json` en este proyecto. El crédito está en la cabecera del archivo.
- **Licencia:** MIT, confirmada en la ficha de 21st.dev (2026-12-11). El aviso completo está en `THIRD_PARTY_NOTICES.md`.

### Cambios al original (mínimos y documentados en el archivo)

| Cambio | Motivo |
| --- | --- |
| LED por defecto `#357df4` (antes `#ff8a1f`) y borde de escaneo frío `#eaf4ff` | Se elimina todo el naranja |
| Clases Tailwind sin prefijo pasan a `ROBOT_CSS` con alcance `data-slot` | El proyecto usa el prefijo `tw:` |
| Props `onSceneReady` / `onSceneError` | Mantener el póster hasta que WebGL dibuja, y conservarlo si falla |
| Prop `accentColor` (acentos secundarios, separados de los ojos) | Paleta A: ojos azules y acentos cian |
| Etiquetas accesibles en español | Coherencia del sitio |

## 3. Paleta A aplicada

| Parte | Color |
| --- | --- |
| Carcasa | `#F0F5FF` |
| Visor y pantalla | `#070C17` |
| Mecánica (metal, ruedas) | `#121F33` |
| Ojos y luces principales | `#357DF4` |
| Acentos secundarios | `#77CFFF` |

La pantalla interior muestra «NEXO / DIGITAL STUDIO» en Manrope. Al pasar el cursor o al abrir el panel, el brillo sube del 100 % al 125 %, de forma sutil.

## 4. Comportamiento

- **En reposo:** parpadeo (cada 5,2 s), respiración y balanceo, pequeños giros de cabeza y saludo ocasional (cada 16 s).
- **Escritorio:** la cabeza sigue el cursor con suavidad.
- **Móvil (puntero grueso):** no sigue el cursor.
- **Hover:** se eleva 3 px y el halo se aviva, sin brillo exagerado.
- **Clic:** el visor se levanta (estado activo) y se abre el panel.
- **Cierre:** botón ✕, clic fuera o Escape. El foco vuelve al robot al cerrar con ✕ o Escape.

### Panel

- Diálogo no modal (`role="dialog"`, `aria-modal="false"`).
- Opciones: Sitio web · Sistema web / software · Aplicación móvil · Automatización con IA · Consultoría / proyecto personalizado. Los textos de los mensajes son exactamente los del brief.
- Los enlaces abren en una pestaña nueva con `rel="noopener noreferrer"` y un aviso para lectores de pantalla.
- **WhatsApp:** se reutiliza `whatsappUrl` de `src/lib/content.ts` (mismo número, 593984447960). No se creó `src/lib/whatsapp.ts`, porque duplicaría la utilidad existente.

## 5. Carga y rendimiento

Al cargar la página solo se envía un **póster WebP estático** del mismo robot (320×400, 6,4 KB). three.js no se descarga.

1. **Primera señal de una persona** (mover el puntero, tocar, desplazarse, teclear): empieza la descarga del código 3D. Esto es solo red, sin coste para el hilo principal.
2. **Montaje de la escena:** crear la escena WebGL cuesta una tarea larga, así que espera a que la página lleve **1,8 s en calma** (sin desplazamiento ni teclas) y a un momento ocioso (`requestIdleCallback`). Así nunca frena un scroll ni la animación de una sección.
   - Hallazgo de QA: con montaje inmediato, la tarea larga (≈1,1 s en Chromium sin GPU) congelaba el trazo del Laboratorio. Esto ya está corregido y lo cubre una prueba.
3. **Intención hacia el asistente** (hover, foco o clic en el robot): la escena se monta de inmediato.
4. Cuando la escena ha dibujado dos fotogramas, el póster se desvanece.

**Código 3D diferido:** unos 276 KB gzip en total (three ≈101 KB, R3F/drei ≈88 KB, resto ≈87 KB). Nunca forma parte de la carga inicial.

- La carga inicial de la Home sigue en 15–17 archivos JS.
- La prueba de presupuesto JS de `site.spec` (< 350 KB en `/` y `/contacto`) pasa.

### Respaldos

- **Sin WebGL, con `saveData` o con fallo de la escena:** se queda el póster. El panel funciona igual.
- **Con `prefers-reduced-motion`:** póster estático y sin animaciones del panel.

## 6. Dependencias

| Paquete | Versión | Tipo |
| --- | --- | --- |
| `three` | ^0.187.0 | producción |
| `@react-three/fiber` | ^9.8.2 | producción |
| `@react-three/drei` | ^10.7.9 | producción |
| `@types/three` | ^0.187.0 | desarrollo |

drei trae `cross-env`, y con él `cross-spawn` pasó a producción con un aviso crítico. Se corrigió con `npm update cross-spawn` (7.0.6 → 7.1.2, solo el lockfile).

**Resultado:** `npm audit --omit=dev` da 0 vulnerabilidades.

## 7. Accesibilidad

- El botón tiene nombre accesible («Hola, soy Nexo. Cotiza tu proyecto por WhatsApp»), `aria-expanded`, `aria-haspopup="dialog"` y `aria-controls` cuando el panel está abierto.
- Se usa con teclado (Enter abre el panel y mueve el foco a él; el orden de Tab es ✕ y luego las opciones) y el foco es visible en cian.
- El canvas es decorativo (`aria-hidden`). El póster lleva `alt=""`.
- axe sin infracciones, con el panel cerrado y abierto.
- Objetivos táctiles de 40–46 px. El panel cabe desde 375 px sin desbordar.

## 8. QA

### Prueba nueva: `tests/e2e/nexo-assistant.spec.ts`

Se ejecuta en los 7 tamaños, en el proyecto de movimiento reducido y en Firefox y WebKit vía el workflow «Portfolio cross-browser». Comprueba:

- posición fija abajo a la derecha en 4 rutas, fuera de `main` y del hero;
- póster sin three.js en la carga inicial;
- la escena espera un momento de calma, y el foco la monta al instante;
- los 6 enlaces de WhatsApp, con su texto exacto, `target` y `rel`;
- el popup con el mensaje de «Aplicación móvil»;
- los tres modos de cierre y la devolución del foco;
- teclado, axe, ausencia de desbordes y ausencia en `/admin`.

### Resultados locales en Chromium

Suite completa: **550 correctas, 30 omitidas, 2 fallos ajenos al asistente.**

- `v4-1 … record a short real-motion browser demonstration`: necesita ffmpeg y falla también en `main`.
- `v5b-p2 … anclaje directo` en mobile-375: intermitente. Repetida 16 veces, pasó las 16.

Firefox y WebKit se validan en CI.

### Evidencia

En `docs/evidence/nexo-assistant-v1/`:

- Home y panel abierto en 375, 390, 768, 1440 y 1920.
- Robot ampliado, en reposo y activo.

## 9. Riesgos y notas

- **Solapamiento en móvil:** en 375–430 px el robot queda sobre el extremo derecho de los CTA del hero, que ocupan todo el ancho. Esos CTA siguen pulsables en el centro. Si molesta, se puede reducir el robot en móvil o subirlo al hacer scroll.
- **Aviso en consola:** three.js 0.187 avisa de que `THREE.Clock` está obsoleto. Viene de R3F y no rompe nada.
- **Coste de la escena:** en equipos sin GPU dedicada, crearla es una tarea larga única. Por eso solo ocurre en un momento de calma o cuando la persona se dirige al robot.
- **Brief incompleto:** el brief llegó cortado tras el §9. Si había requisitos posteriores, faltan.
