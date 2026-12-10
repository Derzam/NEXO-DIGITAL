import { whatsappUrl } from "@/lib/content";

/**
 * NEXO-ASSISTANT-V1 · Opciones del panel del asistente. Cada una abre WhatsApp con un
 * mensaje distinto, construido con la utilidad compartida `whatsappUrl` (src/lib/content.ts).
 */
export type AssistantOptionId = "sitio-web" | "software" | "app-movil" | "automatizacion-ia" | "personalizado";

export type AssistantOption = {
  id: AssistantOptionId;
  label: string;
  message: string;
};

export const assistantOptions: readonly AssistantOption[] = [
  {
    id: "sitio-web",
    label: "Sitio web",
    message: "Hola, vi la página de Nexo Digital Studio y quiero cotizar un sitio web para mi negocio.",
  },
  {
    id: "software",
    label: "Sistema web / software",
    message: "Hola, vi la página de Nexo Digital Studio y quiero cotizar un sistema web o software a medida.",
  },
  {
    id: "app-movil",
    label: "Aplicación móvil",
    message: "Hola, vi la página de Nexo Digital Studio y quiero cotizar una aplicación móvil.",
  },
  {
    id: "automatizacion-ia",
    label: "Automatización con IA",
    message: "Hola, vi la página de Nexo Digital Studio y quiero cotizar una automatización o solución con IA.",
  },
  {
    id: "personalizado",
    label: "Consultoría / proyecto personalizado",
    message: "Hola, vi la página de Nexo Digital Studio y quiero hablar sobre un proyecto personalizado.",
  },
];

/** The panel's secondary button: a general conversation, without a project type. */
export const assistantGeneralMessage = "Hola, vi la página de Nexo Digital Studio y quiero hablar con ustedes.";

export const assistantWhatsappUrl = (message: string) => whatsappUrl(message);
