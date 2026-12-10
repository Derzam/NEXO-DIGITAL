/**
 * Fuente única del Laboratorio digital de /v6. Cada variante gobierna, a la vez,
 * el trazo del único <path> principal, su grosor, el nombre y los tres datos.
 * Los datos describen este mismo sitio (NEXO-V6-P3: redactados para clientes, sin
 * jerga de pruebas); no son métricas de clientes ni resultados comerciales.
 */
export type LabLabel = { x: number; y: number; text: string };

export type LabVariant = {
  id: "web" | "software" | "automatizacion";
  name: string;
  title: string;
  summary: string;
  strokeWidth: number;
  d: string;
  labels: readonly LabLabel[];
  facts: readonly [string, string, string];
};

export const labVariants: readonly LabVariant[] = [
  {
    id: "web",
    name: "Web",
    title: "Un sitio que se construye por capas.",
    summary: "Estructura, contenido y acción: el esqueleto de una página antes del diseño final.",
    strokeWidth: 1.25,
    d: [
      "M40 40 H600 V320 H40 Z",
      "M40 72 H600",
      "M58 56 h8 M74 56 h8 M90 56 h8",
      "M72 102 H216 M408 102 H568",
      "M72 142 H352 M72 166 H312",
      "M72 198 H264",
      "M72 222 H172 V250 H72 Z",
      "M392 130 H568 V258 H392 Z",
      "M392 258 L450 200 L490 232 L528 186 L568 228",
      "M72 290 H224 M264 290 H416 M456 290 H568",
    ].join(" "),
    labels: [],
    facts: [
      "Se adapta a 7 anchos de pantalla, del teléfono de 375 px al monitor de 1920 px.",
      "Su accesibilidad se revisa frente a las pautas WCAG 2.1 AA.",
      "Funciona en los motores de Chrome, Firefox y Safari.",
    ],
  },
  {
    id: "software",
    name: "Software",
    title: "Un panel que ordena la operación.",
    summary: "Navegación lateral, indicadores, tabla y tendencia: la forma de un sistema administrativo.",
    strokeWidth: 1.75,
    d: [
      "M40 40 H600 V320 H40 Z",
      "M168 40 V320",
      "M62 74 H146 M62 108 H134 M62 134 H142 M62 160 H126",
      "M168 78 H600",
      "M196 104 H300 V150 H196 Z M324 104 H428 V150 H324 Z M452 104 H572 V150 H452 Z",
      "M196 178 H572 M196 202 H572 M196 226 H572",
      "M196 296 L252 272 L304 282 L364 246 L424 258 L484 222 L572 232",
    ].join(" "),
    labels: [],
    facts: [
      "El panel de administración exige inicio de sesión.",
      "Las reseñas solo se publican después de una moderación.",
      "La base de datos controla el acceso registro por registro.",
    ],
  },
  {
    id: "automatizacion",
    name: "Automatización",
    title: "Entrada, proceso y acción.",
    summary: "Un flujo que recibe datos, los valida y deja lista la siguiente acción.",
    strokeWidth: 2.5,
    d: [
      "M48 140 H184 V220 H48 Z",
      "M184 180 H252 M240 170 L252 180 L240 190",
      "M256 116 H384 V244 H256 Z",
      "M280 160 H360 M280 180 H344 M280 200 H352",
      "M388 180 H452 M440 170 L452 180 L440 190",
      "M456 140 H592 V220 H456 Z",
      "M500 182 L516 198 L548 164",
    ].join(" "),
    labels: [
      { x: 116, y: 124, text: "Entrada" },
      { x: 320, y: 100, text: "Proceso" },
      { x: 524, y: 124, text: "Acción" },
    ],
    facts: [
      "Entrada: el formulario de contacto ordena tu solicitud.",
      "Proceso: cada reseña se valida antes de guardarse.",
      "Acción: WhatsApp se abre con el mensaje listo y tú decides enviarlo.",
    ],
  },
];
