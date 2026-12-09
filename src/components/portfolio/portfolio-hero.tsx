import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { INTRO_SCRIPT } from "./intro";
import { portfolioProjects } from "./projects";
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

const LLEVAKI_CROP = { x: 960, y: 120, width: 360, height: 610 };

export function PortfolioHero() {
  const [orventi, llevaki] = portfolioProjects;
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

          <figure className={styles.scene} aria-labelledby="portfolio-hero-scene-note">
            <div className={`${styles.window} ${styles.depthScene}`}>
              <div className={styles.windowBar} aria-hidden="true">
                <span />
                <span />
                <span />
                <strong>orventi · demo</strong>
              </div>
              <div className={styles.windowScreen}>
                <Image
                  src={orventi.image!.src}
                  alt={orventi.image!.alt}
                  width={orventi.image!.width}
                  height={orventi.image!.height}
                  priority
                  sizes="(max-width: 767px) 88vw, (max-width: 1199px) 70vw, 620px"
                />
              </div>
              <p className={styles.chip}>
                <span>{orventi.index}</span> {orventi.category}
              </p>
            </div>
            <div className={`${styles.phone} ${styles.depthPhone}`}>
              <div className={styles.phoneCrop}>
                <Image
                  src={llevaki.image!.src}
                  alt="Vista móvil de LlevaKí con comercios de demostración"
                  width={llevaki.image!.width}
                  height={llevaki.image!.height}
                  sizes="(max-width: 767px) 160vw, (max-width: 1199px) 120vw, 1360px"
                  style={{
                    width: `${(llevaki.image!.width / LLEVAKI_CROP.width) * 100}%`,
                    height: "auto",
                    left: `${(-LLEVAKI_CROP.x / LLEVAKI_CROP.width) * 100}%`,
                    top: `${(-LLEVAKI_CROP.y / LLEVAKI_CROP.height) * 100}%`,
                  }}
                />
              </div>
              <p className={styles.chip}>
                <span>{llevaki.index}</span> {llevaki.category}
              </p>
            </div>
            <figcaption id="portfolio-hero-scene-note" className={styles.sceneNote}>
              Capturas de demostración de ORVENTI y LlevaKí, con datos y nombres de prueba.
            </figcaption>
          </figure>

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
                  <a href={`#proyecto-${project.id}`}>
                    <span className={styles.indexNumber}>{project.index}</span>
                    <span className={styles.indexName}>{project.name}</span>
                    <span className={styles.indexCategory}>{project.category}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
}
