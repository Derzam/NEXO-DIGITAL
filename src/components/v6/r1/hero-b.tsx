import Link from "next/link";
import { whatsappUrl } from "@/lib/content";
import { R1Nav } from "./r1-nav";
import styles from "./r1.module.css";

const QUOTE = whatsappUrl("Hola, quiero cotizar un proyecto digital con Nexo Digital Studio.");

const index = [
  ["01", "Web", "Sitios corporativos y landing pages"],
  ["02", "Software", "Sistemas web a medida"],
  ["03", "Apps", "Aplicaciones móviles"],
  ["04", "IA", "Automatización e inteligencia artificial"],
] as const;

/**
 * Propuesta B · tecnológica editorial. Rejilla de 12 columnas como el portafolio,
 * H1 monumental a la izquierda, el ratón en una lámina elevada (superficie #121f33,
 * borde cian, perspectiva como la ventana del portafolio) y un índice numerado.
 * NEXO en contorno cian recorre la base, recortado por el marco.
 */
export function HeroB() {
  return (
    <div className={`${styles.root} ${styles.b}`}>
      <R1Nav />
      <section className={styles.heroB} aria-labelledby="r1b-title">
        <div className={styles.bGrid}>
          <div className={styles.bCopy}>
            <p className={styles.label}>
              Nexo Digital Studio <span aria-hidden="true">/</span> Ecuador
            </p>
            <h1 id="r1b-title" className={styles.bTitle}>
              <span className={styles.bLine}>Todo comienza</span>
              <span className={`${styles.bLine} ${styles.blue}`}>con un clic.</span>
            </h1>
            <span className={styles.rule} aria-hidden="true" />
            <p className={styles.lede}>
              Diseñamos y desarrollamos sitios web, software a medida, aplicaciones, automatizaciones e inteligencia
              artificial para que tu negocio dé el siguiente paso.
            </p>
            <div className={styles.actions}>
              <a className={`${styles.cta} ${styles.ctaPrimary}`} href={QUOTE} target="_blank" rel="noopener noreferrer">
                <span>Cotizar proyecto</span>
                <span className={styles.ctaMark} aria-hidden="true">↗</span>
                <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
              </a>
              <Link className={styles.cta} href="/servicios">
                <span>Explorar servicios</span>
                <span className={styles.ctaMark} aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          <div className={styles.bPlate} aria-hidden="true">
            <div className={styles.bPlateBar}>
              <span />
              <span />
              <span />
              <strong>K0 · el primer clic</strong>
            </div>
            <div className={styles.bPlateBody}>
              <div className={styles.bSpot} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.bMouse}
                src="/images/v6/nexo-v6-mouse-premium.webp"
                width={1000}
                height={576}
                alt=""
                fetchPriority="high"
              />
              <p className={styles.bCoords}>
                <span>x 0.00</span>
                <span>y 0.00</span>
                <span>−14°</span>
              </p>
            </div>
            <p className={styles.chip}>
              <span>01</span> Desde aquí: web · software · apps · IA
            </p>
          </div>
          <div className={styles.bIndex}>
            <ol aria-label="Qué hacemos">
              {index.map(([n, name, text]) => (
                <li key={n}>
                  <span className={styles.bIndexN}>{n}</span>
                  <span className={styles.bIndexName}>{name}</span>
                  <span className={styles.bIndexText}>{text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p className={styles.bWord} aria-hidden="true">
          NEXO
        </p>
      </section>
    </div>
  );
}
