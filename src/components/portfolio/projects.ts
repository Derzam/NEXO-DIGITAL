/**
 * Referencias del portafolio (NEXO-V5B-P2). Fuente de datos única y tipada para
 * /portafolio (índice, filtros y carrusel) y para la sección «Material» de la Home.
 *
 * Reglas de veracidad: solo se publican funcionalidades visibles en las capturas
 * o declaradas por el propietario sin condición; las que dependían de una
 * verificación quedan fuera (ver docs/NEXO-V5B-P2-PORTFOLIO-EXPANSION.md §13).
 * No se publican métricas, usuarios, ventas ni resultados comerciales.
 */

/** Cómo se presenta la captura dentro del objeto 3D. */
export type ProjectPresentation = "desktop-system" | "mobile-app" | "website" | "concept";

/** Filtros por categoría. «todos» no es una categoría de proyecto. */
export type ProjectFilter = "sitios-web" | "sistemas" | "apps" | "conceptos";

export type ProjectTone = "cyan" | "violet" | "blue" | "indigo" | "emerald" | "lavender" | "plum";

export type ProjectAction = { label: string; href?: string; whatsapp?: string };

export type PortfolioProject = {
  id: string;
  index: string;
  name: string;
  /** Nombre corto para el índice y los indicadores (p. ej. «Rider» dentro de LlevaKí). */
  shortName?: string;
  /** Ecosistema al que pertenece, para agrupar en el índice. */
  family?: string;
  category: string;
  /** Categoría breve para el índice del hero (una línea). */
  indexLabel: string;
  sector?: string;
  client?: string;
  subtitle: string;
  description: string;
  /** Naturaleza: desarrollo real, entorno Demo o exploración conceptual. */
  nature: string;
  /** Solo funcionalidades verificadas. */
  features: readonly string[];
  note: string;
  presentation: ProjectPresentation;
  filter: ProjectFilter;
  image?: { src: string; width: number; height: number; alt: string };
  tone: ProjectTone;
  action: ProjectAction;
  secondary?: ProjectAction;
  /** URL pública verificada. Si falta, el enlace queda pendiente y no se muestra. */
  publicUrl?: string;
  /** Visible en el resumen de la Home. */
  featured?: boolean;
};

export const projectFilters: readonly { id: ProjectFilter | "todos"; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "sitios-web", label: "Sitios web" },
  { id: "sistemas", label: "Sistemas empresariales" },
  { id: "apps", label: "Aplicaciones móviles" },
  { id: "conceptos", label: "Conceptos" },
];

const appService: ProjectAction = { label: "Ver el servicio de aplicaciones móviles", href: "/servicios/aplicaciones-moviles" };

export const portfolioProjects: readonly PortfolioProject[] = [
  {
    id: "orventi",
    index: "01",
    name: "ORVENTI",
    category: "Sistema web empresarial",
    indexLabel: "Sistema web empresarial",
    subtitle: "Gestión empresarial para negocios y bodegas.",
    description:
      "Ejemplo de una plataforma administrativa que integra inventario, compras, ventas, clientes y control de bodegas en una misma experiencia digital.",
    nature: "Referencia tecnológica · entorno Demo",
    features: ["Control de inventario", "Compras y ventas", "Gestión de bodegas", "Clientes y proveedores", "Reportes administrativos"],
    note: "Captura del entorno Demo, con datos de prueba.",
    presentation: "desktop-system",
    filter: "sistemas",
    image: { src: "/images/projects/orventi.webp", width: 1600, height: 757, alt: "Pantalla de inventario y Kardex valorizado de ORVENTI Demo" },
    tone: "cyan",
    action: { label: "Solicitar un sistema similar", whatsapp: "Hola, quiero solicitar un sistema web empresarial similar a ORVENTI para mi negocio." },
    secondary: { label: "Ver referencias en servicios", href: "/servicios#proyectos-referencia" },
    featured: true,
  },
  {
    // Conserva el identificador público «llevaki» (#proyecto-llevaki).
    id: "llevaki",
    index: "02",
    name: "LlevaKí App Delivery",
    shortName: "App Delivery",
    family: "LlevaKí",
    category: "Aplicación móvil de pedidos y delivery",
    indexLabel: "App de pedidos",
    sector: "Comercio local y distribución",
    subtitle: "Tu ciudad, más cerca de lo que necesitas.",
    description:
      "Aplicación móvil diseñada para conectar a los consumidores con comercios locales, facilitando el descubrimiento de productos, la exploración de categorías y la realización de pedidos desde una experiencia digital integrada.",
    nature: "Aplicación móvil desarrollada por Nexo · ecosistema LlevaKí",
    features: ["Exploración de comercios locales", "Búsqueda de productos y establecimientos", "Categorías de productos", "Sección de pedidos", "Favoritos", "Dirección de entrega", "Notificaciones"],
    note: "Captura real de la aplicación. El nombre de la persona usuaria y la dirección de entrega se reemplazaron por marcadores neutros.",
    presentation: "mobile-app",
    filter: "apps",
    image: {
      src: "/images/projects/llevaki-delivery.webp",
      width: 714,
      height: 1371,
      alt: "Pantalla principal de LlevaKí App Delivery con el saludo «¿Qué se te antoja hoy?», buscador, categorías y un comercio destacado",
    },
    tone: "violet",
    action: { label: "Solicitar una aplicación similar", whatsapp: "Hola, quiero solicitar una aplicación móvil de pedidos y delivery similar a LlevaKí." },
    secondary: appService,
    featured: true,
  },
  {
    id: "llevaki-rider",
    index: "03",
    name: "LlevaKí Rider",
    shortName: "Rider",
    family: "LlevaKí",
    category: "Aplicación móvil para repartidores",
    indexLabel: "App para repartidores",
    sector: "Logística y distribución",
    subtitle: "Tecnología para conectar cada entrega.",
    description:
      "Aplicación especializada para los repartidores del ecosistema LlevaKí, orientada a facilitar la gestión de las operaciones de entrega mediante una interfaz móvil diseñada para su actividad diaria.",
    nature: "Aplicación móvil desarrollada por Nexo · ecosistema LlevaKí",
    features: ["Acceso exclusivo para repartidores autorizados", "Inicio de sesión con Google", "Inicio de sesión con correo electrónico", "Panel del repartidor"],
    note: "Captura real de la pantalla de acceso. Solo se enumeran las funciones visibles en ella.",
    presentation: "mobile-app",
    filter: "apps",
    image: {
      src: "/images/projects/llevaki-rider.webp",
      width: 714,
      height: 1430,
      alt: "Pantalla de inicio de sesión de LlevaKí Rider con acceso mediante Google o correo electrónico",
    },
    tone: "plum",
    action: { label: "Solicitar una solución logística similar", whatsapp: "Hola, quiero solicitar una aplicación para repartidores similar a LlevaKí Rider." },
    secondary: appService,
  },
  {
    id: "llevaki-negocios",
    index: "04",
    name: "LlevaKí Negocios",
    shortName: "Negocios",
    family: "LlevaKí",
    category: "Aplicación móvil de gestión comercial",
    indexLabel: "App de gestión comercial",
    sector: "Restaurantes y comercios",
    subtitle: "El control de tu negocio, desde un solo lugar.",
    description:
      "Aplicación de gestión para los comercios que forman parte del ecosistema LlevaKí. Centraliza las operaciones comerciales, la administración del catálogo y el control de los pedidos recibidos.",
    nature: "Aplicación móvil desarrollada por Nexo · ecosistema LlevaKí",
    features: [
      "Panel administrativo del comercio",
      "Resumen de ventas",
      "Gestión de pedidos",
      "Administración del menú",
      "Control de precios",
      "Disponibilidad de productos",
      "Apertura y cierre del negocio",
      "Notificaciones",
    ],
    note: "Captura real del panel de un comercio, sin pedidos ni ventas registrados en ese momento.",
    presentation: "mobile-app",
    filter: "apps",
    image: {
      src: "/images/projects/llevaki-negocios.webp",
      width: 714,
      height: 1431,
      alt: "Panel del negocio en LlevaKí Negocios con ventas del día, pedidos activos, interruptor de apertura y gestión del menú",
    },
    tone: "indigo",
    action: { label: "Solicitar una aplicación para mi negocio", whatsapp: "Hola, quiero solicitar una aplicación de gestión para mi negocio similar a LlevaKí Negocios." },
    secondary: appService,
  },
  {
    id: "llevaki-web",
    index: "05",
    name: "LlevaKí Sitio web",
    shortName: "Sitio web",
    family: "LlevaKí",
    category: "Sitio web de la plataforma",
    indexLabel: "Sitio web de la plataforma",
    sector: "Comercio local y distribución",
    subtitle: "Tu ciudad, más cerca de lo que necesitas.",
    description:
      "Sitio web público del ecosistema LlevaKí en El Guabo, Ecuador. Presenta el servicio a los clientes, explica cómo pedir y conocer la tarifa de entrega antes de confirmar, y abre accesos para negocios y repartidores.",
    nature: "Sitio web desarrollado por Nexo · ecosistema LlevaKí",
    features: [
      "Hero con la experiencia móvil",
      "Explicación de cómo pedir",
      "Exploración de comercios locales",
      "Tarifa de entrega visible antes de confirmar",
      "Sección para negocios",
      "Registro de negocios y portal de negocios",
      "Sección para repartidores",
      "Contacto",
      "Diseño responsive",
    ],
    note: "Captura del sitio publicado en llevaki.com.",
    presentation: "website",
    filter: "sitios-web",
    image: {
      src: "/images/projects/llevaki-web.webp",
      width: 1887,
      height: 861,
      alt: "Página de inicio de llevaki.com con el encabezado «Tu ciudad, más cerca de lo que necesitas» y una vista de la app de pedidos",
    },
    tone: "violet",
    publicUrl: "https://llevaki.com",
    action: { label: "Visitar sitio web", href: "https://llevaki.com" },
    secondary: { label: "Solicitar un sitio web similar", whatsapp: "Hola, quiero solicitar un sitio web para mi plataforma similar al de LlevaKí." },
  },
  {
    id: "mouly-inventarios",
    index: "06",
    name: "Mouly Inventarios",
    category: "Aplicación móvil de gestión de inventarios",
    indexLabel: "App de inventarios",
    sector: "Comercialización de productos cárnicos",
    client: "Frigorífico Mouly",
    subtitle: "Control inteligente de inventarios y operaciones.",
    description:
      "Aplicación desarrollada para Frigorífico Mouly, orientada al registro de ingresos de mercadería, control de inventario, seguimiento de cantidades y generación de reportes semanales y mensuales. Centraliza la información operativa para facilitar el control administrativo.",
    nature: "Desarrollo para cliente · Frigorífico Mouly",
    features: [
      "Registro de ingresos de mercadería",
      "Control de inventario",
      "Registro por unidades",
      "Peso en libras y kilogramos",
      "Historial de movimientos",
      "Reportes semanales y mensuales",
      "Panel de indicadores administrativos",
    ],
    note: "Captura real del panel administrativo, sin ingresos registrados en ese momento.",
    presentation: "mobile-app",
    filter: "apps",
    image: {
      src: "/images/projects/mouly-inventarios.webp",
      width: 714,
      height: 1352,
      alt: "Panel administrativo de Frigorífico Mouly con los ingresos del día en unidades y peso, y accesos rápidos a historial e inventario",
    },
    tone: "emerald",
    action: { label: "Solicitar un sistema de inventario similar", whatsapp: "Hola, quiero solicitar una aplicación de inventarios similar a Mouly Inventarios." },
    secondary: appService,
    featured: true,
  },
  {
    id: "centro-psicologico-dharma",
    index: "07",
    name: "Centro Psicológico Dharma",
    shortName: "Dharma",
    category: "Diseño y desarrollo web corporativo",
    indexLabel: "Sitio web corporativo",
    sector: "Psicología y bienestar emocional",
    client: "Centro Psicológico Dharma",
    subtitle: "Una experiencia digital al servicio del bienestar emocional.",
    description:
      "Sitio web corporativo para comunicar los servicios del centro, presentar a su equipo de especialistas y facilitar el contacto con personas interesadas en recibir atención psicológica, con una identidad cálida, contenido multimedia y navegación intuitiva.",
    nature: "Sitio web de cliente · diseñado y desarrollado por Nexo",
    features: [
      "Diseño web personalizado",
      "Hero multimedia",
      "Servicios y tratamientos",
      "Sección de evaluaciones",
      "Equipo profesional",
      "Información de sedes",
      "Difusión de talleres",
      "Coordinación de consultas por WhatsApp",
      "Diseño responsive",
    ],
    note: "Captura del sitio publicado. Las consultas se coordinan por WhatsApp: no es un sistema de reservas médicas ni muestra datos clínicos.",
    presentation: "website",
    filter: "sitios-web",
    image: {
      src: "/images/projects/centro-psicologico-dharma.webp",
      width: 1901,
      height: 912,
      alt: "Página de inicio de Centro Psicológico Dharma con el encabezado «Somos tu mejor aliado para tu bienestar emocional»",
    },
    tone: "violet",
    publicUrl: "https://centropsicologicodharma.com",
    action: { label: "Visitar sitio web", href: "https://centropsicologicodharma.com" },
    secondary: { label: "Solicitar un sitio web similar", whatsapp: "Hola, quiero solicitar un sitio web corporativo similar al de Centro Psicológico Dharma." },
    featured: true,
  },
  {
    id: "sweets-by-kate",
    index: "08",
    name: "Sweets by Kate",
    category: "Diseño web premium y catálogo digital",
    indexLabel: "Catálogo web premium",
    sector: "Repostería artesanal",
    client: "Sweets by Kate",
    subtitle: "Una experiencia digital que refleja el arte de la repostería.",
    description:
      "Sitio web personalizado para una marca de repostería artesanal. Combina una estética boutique, fotografía de producto y animaciones cinematográficas para explorar sus especialidades y solicitar pedidos personalizados por canales de contacto directo.",
    nature: "Sitio web de cliente · catálogo digital sin pagos en línea",
    features: [
      "Identidad boutique",
      "Hero con animación cinematográfica",
      "Catálogo digital de productos",
      "Menú de especialidades",
      "Galería fotográfica",
      "Carrusel interactivo",
      "Solicitudes personalizadas",
      "Integración con WhatsApp",
      "Animaciones con el desplazamiento",
      "Diseño responsive",
    ],
    note: "Captura del sitio. Catálogo digital: los pedidos se solicitan por contacto directo, sin procesamiento de pagos.",
    presentation: "website",
    filter: "sitios-web",
    image: {
      src: "/images/projects/sweets-by-kate.webp",
      width: 1896,
      height: 842,
      alt: "Página de inicio de Sweets by Kate con un pastel de tres pisos y el encabezado «Dulces hechos a mano, especialmente para ti»",
    },
    tone: "lavender",
    // Dominio de producción pendiente de confirmación: sin enlace público hasta verificarlo.
    action: { label: "Solicitar un sitio web similar", whatsapp: "Hola, quiero solicitar un sitio web similar al de Sweets by Kate para mi marca." },
    secondary: { label: "Ver el servicio de sitios web", href: "/servicios/sitios-corporativos" },
    featured: true,
  },
  {
    id: "estudio-conceptual",
    index: "09",
    name: "Estudio conceptual",
    category: "Exploración de Nexo",
    indexLabel: "Exploración de Nexo",
    subtitle: "Un portal para ordenar una idea antes de construirla.",
    description:
      "Concepto de interfaz que explora cómo reunir el contexto de una solicitud y acompañarla hasta la validación. Es una exploración visual del estudio.",
    nature: "Concepto de diseño · no es un cliente ni un producto entregado",
    features: ["Contexto de la solicitud", "Propuesta y alcance", "Construcción por etapas", "Validación"],
    note: "Concepto de diseño y exploración de Nexo. No representa un cliente ni un producto entregado.",
    presentation: "concept",
    filter: "conceptos",
    tone: "blue",
    action: { label: "Cotizar proyecto", href: "/contacto" },
    featured: true,
  },
];
