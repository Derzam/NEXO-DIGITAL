import Link from "next/link";
import { whatsappUrl } from "@/lib/content";
import { R1Nav } from "./r1-nav";
import styles from "./r1.module.css";

const QUOTE = whatsappUrl("Hola, quiero cotizar un proyecto digital con Nexo Digital Studio.");

/**
 * Propuesta A · cinematográfica. NEXO monumental detrás, el ratón premium delante
 * (contraste por la tipografía clara y un foco radial, sin drop-shadow), un contorno
 * cian de NEXO por encima del ratón para la profundidad y el H1 en primer plano.
 */
export function HeroA() {
  return (
    <div className={`${styles.root} ${styles.a}`}>
      <R1Nav />
      <section className={styles.heroA} aria-labelledby="r1a-title">
        <div className={styles.aLight} aria-hidden="true" />
        <p className={styles.aGiant} aria-hidden="true">
          NEXO
        </p>
        <div className={styles.aStage} aria-hidden="true">
          <div className={styles.aSpot} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.aMouse}
            src="/images/v6/nexo-v6-mouse-premium.webp"
            width={1000}
            height={576}
            alt=""
            fetchPriority="high"
          />
          <div className={styles.aFloor} />
        </div>
        <p className={styles.aOutline} aria-hidden="true">
          NEXO
        </p>
        <div className={styles.aCopy}>
          <p className={styles.label}>
            Nexo Digital Studio <span aria-hidden="true">/</span> Ecuador
          </p>
          <h1 id="r1a-title" className={styles.aTitle}>
            Todo comienza <span className={styles.blue}>con un clic.</span>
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
        <ul className={styles.aStrip} aria-label="Datos del estudio">
          <li><span>01</span> Web</li>
          <li><span>02</span> Software</li>
          <li><span>03</span> Apps</li>
          <li><span>04</span> IA</li>
        </ul>
      </section>
    </div>
  );
}
