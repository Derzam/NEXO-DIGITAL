import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { INTRO_SCRIPT } from "./intro";
import { portfolioProjects, type PortfolioProject } from "./projects";
import styles from "./portfolio-hero.module.css";

/**
 * Kerning de Manrope 800 medido en el navegador (pares X→O y T→A). Al separar
 * una palabra en letras se pierde el kerning del par; se devuelve como margen
 * para que la palabra asentada coincida con la palabra sin dividir.
 */
const KERNING: Record<string, readonly number[]> = {
  NEXO: [0, 0, -0.03, 0],
  DIGITAL: [0, 0, 0, 0, -0.02, 0, 0],
};

type MaskedWordProps = {
  text: keyof typeof KERNING;
  from: "below" | "above";
  reverse?: boolean;
  delay: number;
};

/**
 * Adaptación de MaskedWord: cada letra entra desde el borde de su máscara con
 * una animación CSS. El texto existe en el HTML del servidor, no necesita
 * JavaScript y queda quieto cuando se solicita movimiento reducido.
 */
function MaskedWord({ text, from, reverse = false, delay }: MaskedWordProps) {
  const letters = [...text];
  return (
    <span aria-hidden="true" className={styles.word} data-from={from}>
      {letters.map((letter, index) => {
        const order = reverse ? letters.length - 1 - index : index;
        const kern = KERNING[text][index];
        return (
          <span
            key={`${letter}-${index}`}
            className={styles.mask}
            style={{ marginRight: kern ? `${kern}em` : undefined, "--pf-delay": `${delay + order * 55}ms` } as CSSProperties}
          >
            <span className={styles.letter}>{letter}</span>
          </span>
        );
      })}
    </span>
  );
}

/** Entrada del índice. Las aplicaciones de un ecosistema (LlevaKí) comparten prefijo y numeración contigua. */
function IndexLink({ project }: { project: PortfolioProject }) {
  return (
    <a href={`#proyecto-${project.id}`} data-family={project.family}>
      <span className={styles.indexNumber}>{project.index}</span>
      <span className={styles.indexName}>
        {project.family ? (
          <>
            <span className={styles.indexFamily}>{project.family}</span> {project.shortName}
          </>
        ) : (
          project.name
        )}
      </span>
      <span className={styles.indexCategory}>{project.indexLabel}</span>
    </a>
  );
}

export function PortfolioHero() {
  return (
    <section className={styles.hero} aria-labelledby="portfolio-hero-title" data-motion="off" data-pf-hero>
      {/* La intro se omite si ya se vio en esta sesión; el script corre antes del primer pintado. */}
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      {/* Contorno tipográfico desde la silueta (sin trazos internos de la fuente variable) */}
      <svg width="0" height="0" aria-hidden="true" focusable="false" className={styles.filters}>
        <filter id="pf-ink-outline">
          <feMorphology in="SourceAlpha" operator="erode" radius="1.4" result="inside" />
          <feComposite in="SourceGraphic" in2="inside" operator="out" />
        </filter>
      </svg>
      <div className={styles.curtain} aria-hidden="true" data-pf-curtain>
        <svg viewBox="0 0 1000 420" className={styles.curtainName}>
          <defs>
            <clipPath id="pf-curtain-flood">
              <rect x="0" y="0" width="1000" height="420" className={styles.curtainFlood} />
            </clipPath>
          </defs>
          <g className={styles.curtainOutline} textAnchor="middle">
            <text x="500" y="200" fontSize="236">NEXO</text>
            <text x="500" y="392" fontSize="168">DIGITAL</text>
          </g>
          <g clipPath="url(#pf-curtain-flood)" textAnchor="middle">
            <text x="500" y="200" fontSize="236" className={styles.curtainFirst}>NEXO</text>
            <text x="500" y="392" fontSize="168" className={styles.curtainLast}>DIGITAL</text>
          </g>
        </svg>
        <p className={styles.curtainLabel}>Portafolio / Nexo Digital Studio</p>
      </div>

      <div className={`proposal-container ${styles.stage}`}>
        <div className={styles.canvas} data-pf-canvas>
          <h1 id="portfolio-hero-title" className={styles.name}>
            <span className="tw:sr-only">Portafolio de Nexo Digital Studio</span>
            <span className={`${styles.first} ${styles.depthFirst}`}>
              <MaskedWord text="NEXO" from="below" delay={100} />
            </span>
            <span className={`${styles.last} ${styles.depthLast}`}>
              <MaskedWord text="DIGITAL" from="above" reverse delay={250} />
            </span>
          </h1>

          {/* Gemelo de contorno: solo se muestra dentro del foco que sigue al puntero (InkSpotlight). */}
          <div className={styles.inkLayer} aria-hidden="true">
            <span className={`${styles.first} ${styles.depthFirst} ${styles.inkWord}`}>NEXO</span>
            <span className={`${styles.last} ${styles.depthLast} ${styles.inkWord}`}>DIGITAL</span>
          </div>


          <div className={styles.intro}>
            <p className={styles.label}>
              Portafolio <span aria-hidden="true">/</span> Nexo Digital Studio
            </p>
            <p className={styles.headline}>Ideas que se transforman en experiencias digitales.</p>
            <hr className={styles.rule} />
            <p className={styles.description}>
              Diseñamos y desarrollamos sitios web, plataformas y soluciones de software adaptadas a los retos de cada proyecto.
            </p>
            <div className={styles.actions}>
              <a className={`${styles.cta} ${styles.ctaPrimary}`} href="#proyectos">
                <span>Explorar proyectos</span>
                <span className={styles.ctaMark} aria-hidden="true">
                  <ArrowDown size={18} strokeWidth={2} />
                </span>
              </a>
              <Link className={styles.cta} href="/contacto">
                <span>Cuéntanos tu idea</span>
                <span className={styles.ctaMark} aria-hidden="true">
                  <ArrowUpRight size={18} strokeWidth={2} />
                </span>
              </Link>
            </div>
          </div>

          <nav className={styles.index} aria-label="Índice del portafolio">
            <p className={styles.studio} aria-hidden="true">
              Studio
            </p>
            <ol>
              {portfolioProjects.map((project) => (
                <li key={project.id}>
                  <IndexLink project={project} />
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
}
