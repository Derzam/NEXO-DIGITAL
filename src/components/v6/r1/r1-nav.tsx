import Link from "next/link";
import { NexoWordmark } from "@/components/nexo-wordmark";
import { whatsappUrl } from "@/lib/content";
import styles from "./r1.module.css";

/**
 * NEXO-V6-P2-R1 · exploración. Navegación de la Home con el logotipo oficial y el
 * mismo vocabulario que la cabecera interior y el portafolio (píldora azul).
 */
const links = [
  ["#servicios", "Servicios"],
  ["#laboratorio", "Laboratorio"],
  ["/portafolio", "Portafolio"],
  ["#metodologia", "Proceso"],
  ["#conversemos", "Contacto"],
] as const;

export function R1Nav() {
  return (
    <header className={styles.nav}>
      <Link href="/" className={styles.brand} aria-label="Nexo Digital Studio, ir al inicio">
        <NexoWordmark eager className={styles.logo} />
      </Link>
      <nav aria-label="Secciones de la página" className={styles.navLinks}>
        {links.map(([href, label]) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
      <a
        className={styles.navCta}
        href={whatsappUrl("Hola, quiero cotizar un proyecto digital con Nexo Digital Studio.")}
        target="_blank"
        rel="noopener noreferrer"
      >
        Cotizar proyecto <span aria-hidden="true">↗</span>
        <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
      </a>
      <span className={styles.menuButton} aria-hidden="true">
        <span />
        <span />
      </span>
    </header>
  );
}
