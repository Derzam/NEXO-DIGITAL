/**
 * Referencias del portafolio. Son capturas de demostración y conceptos de Nexo:
 * no contienen métricas, clientes ni resultados comerciales verificados.
 */
export type PortfolioProject = {
  id: string;
  index: string;
  name: string;
  category: string;
  subtitle: string;
  description: string;
  nature: string;
  features: readonly string[];
  note: string;
  image?: { src: string; width: number; height: number; alt: string };
  tone: "cyan" | "violet" | "blue";
  action: { label: string; href?: string; whatsapp?: string };
};

export const portfolioProjects: readonly PortfolioProject[] = [
  {
    id: "orventi",
    index: "01",
    name: "ORVENTI",
    category: "Sistema web empresarial",
    subtitle: "Gestión empresarial para negocios y bodegas.",
    description:
      "Ejemplo de una plataforma administrativa que integra inventario, compras, ventas, clientes y control de bodegas en una misma experiencia digital.",
    nature: "Referencia tecnológica · entorno Demo",
    features: ["Control de inventario", "Compras y ventas", "Gestión de bodegas", "Clientes y proveedores", "Reportes administrativos"],
    note: "Captura del entorno Demo, con datos de prueba.",
    image: { src: "/images/projects/orventi.webp", width: 1600, height: 757, alt: "Pantalla de inventario y Kardex valorizado de ORVENTI Demo" },
    tone: "cyan",
    action: { label: "Solicitar un sistema similar", whatsapp: "Hola, quiero solicitar un sistema web empresarial similar a ORVENTI para mi negocio." },
  },
  {
    id: "llevaki",
    index: "02",
    name: "LlevaKí",
    category: "Plataforma digital",
    subtitle: "Tu ciudad, más cerca de lo que necesitas.",
    description:
      "Referencia de una plataforma que conecta comercios, clientes y repartidores mediante una experiencia digital integrada.",
    nature: "Referencia tecnológica · captura de demostración",
    features: ["Exploración de comercios", "Experiencia de pedidos", "Accesos para negocios", "Interfaces móviles", "Gestión de entregas"],
    note: "Captura de referencia; nombres y valoraciones de demostración.",
    image: { src: "/images/projects/llevaki.webp", width: 1600, height: 765, alt: "Página de LlevaKí con una muestra de la experiencia móvil de pedidos" },
    tone: "violet",
    action: { label: "Solicitar una plataforma similar", whatsapp: "Hola, quiero solicitar una plataforma web y aplicaciones móviles similares a LlevaKí para mi negocio." },
  },
  {
    id: "estudio-conceptual",
    index: "03",
    name: "Estudio conceptual",
    category: "Exploración de Nexo",
    subtitle: "Un portal para ordenar una idea antes de construirla.",
    description:
      "Concepto de interfaz que explora cómo reunir el contexto de una solicitud y acompañarla hasta la validación. Es una exploración visual del estudio.",
    nature: "Concepto de diseño · no es un cliente ni un producto entregado",
    features: ["Contexto de la solicitud", "Propuesta y alcance", "Construcción por etapas", "Validación"],
    note: "Concepto de diseño y exploración de Nexo. No representa un cliente ni un producto entregado.",
    tone: "blue",
    action: { label: "Cotizar proyecto", href: "/contacto" },
  },
];
