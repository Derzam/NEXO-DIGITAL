"use client";

import { forwardRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { WhatsAppGlyph } from "./whatsapp-glyph";
import { assistantGeneralMessage, assistantOptions, assistantWhatsappUrl } from "./assistant-options";
import styles from "./nexo-assistant.module.css";

export const ASSISTANT_PANEL_ID = "nexo-assistant-panel";

type Props = {
  onClose: () => void;
};

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/**
 * NEXO-ASSISTANT-V1 · Panel comercial del asistente. Un diálogo no modal: no bloquea la
 * página, recibe el foco al abrirse y se cierra con su botón, con Escape o al pulsar fuera.
 */
export const NexoAssistantPanel = forwardRef<HTMLDivElement, Props>(function NexoAssistantPanel({ onClose }, ref) {
  return (
    <div
      ref={ref}
      id={ASSISTANT_PANEL_ID}
      className={styles.panel}
      role="dialog"
      aria-modal="false"
      aria-labelledby="nexo-assistant-title"
      aria-describedby="nexo-assistant-text"
      tabIndex={-1}
      data-nexo-assistant-panel=""
    >
      <span className={styles.panelRule} aria-hidden="true" />
      <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar el asistente">
        <X size={18} aria-hidden="true" />
      </button>
      <p className={styles.panelTitle} id="nexo-assistant-title">
        Hola, soy Nexo.
      </p>
      <p className={styles.panelText} id="nexo-assistant-text">
        ¿Qué tipo de proyecto quieres cotizar?
      </p>
      <ul className={styles.options} aria-label="Tipos de proyecto">
        {assistantOptions.map((option) => (
          <li key={option.id}>
            <a
              className={styles.option}
              href={assistantWhatsappUrl(option.message)}
              data-assistant-option={option.id}
              {...external}
            >
              <span>{option.label}</span>
              <ArrowUpRight size={16} aria-hidden="true" className={styles.optionMark} />
              <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
            </a>
          </li>
        ))}
      </ul>
      <a className={styles.whatsapp} href={assistantWhatsappUrl(assistantGeneralMessage)} data-assistant-option="general" {...external}>
        <WhatsAppGlyph size={19} />
        Hablar por WhatsApp
        <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
      </a>
      <p className={styles.panelNote}>WhatsApp se abre con el mensaje listo para que lo revises y lo envíes.</p>
    </div>
  );
});
