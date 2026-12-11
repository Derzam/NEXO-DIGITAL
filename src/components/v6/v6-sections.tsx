import Link from "next/link";
import type { ReactNode } from "react";
import { portfolioProjects, type PortfolioProject } from "@/components/portfolio/projects";
import { PortfolioPreview } from "@/components/proposal/product-previews";
import { industries, processSteps, services, whatsappUrl } from "@/lib/content";
import { faqQuestions } from "@/lib/faq";
import type { PublishedReview } from "@/lib/published-reviews";
import { darkReviewFormSkin, ReviewForm } from "@/components/proposal/review-form";
import { NexoWordmark } from "@/components/nexo-wordmark";
import { DigitalLab } from "./digital-lab";
import { ProjectFolders, type ProjectFolder } from "./project-folders";
import { ServiceGallery, type GalleryChapter, type GalleryScene } from "./service-gallery";
import folderStyles from "./project-folders.module.css";
import styles from "./v6.module.css";

/** "home" is the public editorial Home (/); "prototype" is the unindexed /v6 reference. */
export type V6Variant = "home" | "prototype";

const QUOTE_URL = whatsappUrl("Hola, quiero cotizar un proyecto digital con Nexo Digital Studio.");
const external = { target: "_blank", rel: "noopener noreferrer" } as const;

// Section anchors keep the ids the previous Home exposed (/#servicios, /#portafolio,
// /#metodologia, /#resenas, /#preguntas, /#conversemos); the prototype's own ids
// (#material, #proceso, #contacto) live on the first visible block of each section.
// NEXO-V6-POSTMERGE-01: «Portafolio» opens the full V5B page (/portafolio); the Home's
// #portafolio section stays as a preview («Proyectos destacados», NEXO-V6-P3) with its own link to the page.
const navLinks = [
  ["#servicios", "Servicios"],
  ["#laboratorio", "Laboratorio"],
  ["/portafolio", "Portafolio"],
  ["#metodologia", "Proceso"],
  ["#conversemos", "Contacto"],
] as const;

/**
 * Every nav entry goes through the App Router, the in-page ones too. A native fragment
 * link creates a history entry the router does not own: after Home → #servicios →
 * /portafolio, Back changed the URL to /#servicios but left /portafolio on screen.
 */
function NavLink({ href, label }: { href: string; label: string }) {
  return <Link href={href}>{label}</Link>;
}

// Site pages, offered in the mobile menu and the footer so the editorial Home keeps
// every destination of the interior header and footer. Servicios is not repeated here:
// it is a section of this page (NEXO-SERVICES-CONSOLIDATION-01), listed under «En esta página».
const siteLinks = [
  ["/soluciones", "Soluciones"],
  ["/portafolio", "Portafolio"],
  ["/nosotros", "Nosotros"],
  ["/blog", "Blog"],
  ["/contacto", "Contacto"],
] as const;

function Em({ children }: { children: ReactNode }) {
  return <em className={styles.em}>{children}</em>;
}

function Kicker({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className={styles.kicker}>
      <span className={styles.kickerN} aria-hidden="true">
        {n}
      </span>
      {children}
    </p>
  );
}

const LETTERS = ["N", "E", "X", "O"] as const;

/**
 * Monumental NEXO (Manrope 800), as on /portafolio. In the hero it sits behind the
 * product; its cyan outline twin (`data-v6-outline`) repeats the same letters on a
 * layer above the product and is clipped to the corner where the product rests, so
 * the product reads as standing between the two layers of the name.
 */
export function Wordmark({ variant }: { variant: "hero" | "close" }) {
  return (
    <div
      className={variant === "hero" ? styles.wordmarkHero : styles.wordmarkClose}
      data-v6-wordmark={variant}
      role="img"
      aria-label="Nexo"
    >
      {LETTERS.map((letter, index) => (
        <span key={letter} aria-hidden="true" className={styles.letter} style={{ ["--i" as string]: index }}>
          {letter}
        </span>
      ))}
      {variant === "hero" ? (
        <div className={styles.wordmarkOutline} data-v6-outline="" aria-hidden="true">
          {LETTERS.map((letter, index) => (
            <i key={letter} className={styles.letter} style={{ ["--i" as string]: index }}>
              {letter}
            </i>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function V6Nav({ variant }: { variant: V6Variant }) {
  const sections = variant === "home" ? "Secciones de la página" : "Secciones del prototipo";
  return (
    <header className={styles.nav} data-v6-avoid="nav">
      <Link href="/" className={styles.brand} aria-label="Nexo Digital Studio, ir al inicio del sitio">
        <NexoWordmark eager className={styles.logo} />
      </Link>
      <nav aria-label={sections} className={styles.navLinks}>
        {navLinks.map(([href, label]) => (
          <NavLink key={href} href={href} label={label} />
        ))}
      </nav>
      <a className={`${styles.button} ${styles.navButton}`} href={QUOTE_URL} {...external}>
        Cotizar proyecto
        <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
      </a>
      <details className={styles.menu} data-v6-menu="">
        <summary className={styles.menuToggle}>
          <span className={styles.menuIcon} aria-hidden="true" />
          Menú
        </summary>
        <nav aria-label={`${sections}, menú`} className={styles.menuPanel}>
          {variant === "home" ? <p className={styles.menuGroup}>En esta página</p> : null}
          {/* On the Home, site pages are listed once, under «Páginas». */}
          {navLinks
            .filter(([href]) => variant !== "home" || !href.startsWith("/"))
            .map(([href, label]) => (
              <NavLink key={href} href={href} label={label} />
            ))}
          {variant === "home" ? (
            <>
              <p className={styles.menuGroup}>Páginas</p>
              {siteLinks.map(([href, label]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </>
          ) : null}
          <a className={styles.button} href={QUOTE_URL} {...external}>
            Cotizar proyecto
            <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
          </a>
        </nav>
      </details>
    </header>
  );
}

/** Button content shared with /portafolio: label plus a disc with the direction mark. */
function Cta({ children, mark }: { children: ReactNode; mark: "↗" | "→" }) {
  return (
    <>
      <span>{children}</span>
      <span className={styles.disc} aria-hidden="true">
        {mark}
      </span>
    </>
  );
}

/**
 * Hero · dirección A (cinematográfica), aprobada en NEXO-V6-P2-R1. NEXO monumental
 * detrás, el ratón premium (el producto viajero, K0) en la escena reservada y el
 * contorno cian de NEXO por delante; el H1 y las CTA quedan en primer plano.
 * Contraste del ratón: la tipografía clara, un foco radial y una sombra de suelo,
 * todos gradientes (ningún filtro sobre la imagen).
 */
export function V6Hero() {
  return (
    <section id="inicio" className={styles.hero} data-v6-hero="" data-motion="off" aria-labelledby="v6-title">
      <Wordmark variant="hero" />
      <div className={styles.stage} data-v6-stage="" aria-hidden="true">
        <span className={styles.stageSpot} />
        <span className={styles.stageFloor} />
      </div>
      <div className={styles.heroCopy}>
        <p className={styles.kicker} data-v6-avoid="kicker">
          Nexo Digital Studio <span className={styles.kickerSlash}>/</span> Ecuador
        </p>
        <h1 id="v6-title" className={styles.h1} data-v6-avoid="h1">
          Todo comienza <Em>con un clic.</Em>
        </h1>
        <span className={styles.gradientRule} aria-hidden="true" />
        <p className={styles.lede}>
          Diseñamos y desarrollamos sitios web, software a medida, aplicaciones, automatizaciones e inteligencia
          artificial para que tu negocio dé el siguiente paso.
        </p>
        <div className={styles.actions} data-v6-avoid="cta">
          <a className={styles.button} href={QUOTE_URL} {...external}>
            <Cta mark="↗">Cotizar proyecto</Cta>
            <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
          </a>
          <Link className={styles.buttonGhost} href="/#servicios">
            <Cta mark="→">Explorar servicios</Cta>
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * NEXO-V6-P4-B: the nine services, grouped in six chapters. Titles, texts, bullets and links come
 * from src/lib/content.ts (the single source); here only the grouping, the chapter names and the
 * drawn scene of each chapter are set.
 */
const serviceChapters: readonly {
  id: string;
  label: string;
  tag: string;
  scene: GalleryScene;
  glow: string;
  slugs: readonly string[];
}[] = [
  { id: "web", label: "Desarrollo web", tag: "Web", scene: "web", glow: "#163a73", slugs: ["sitios-corporativos", "landing-pages"] },
  { id: "software", label: "Software empresarial", tag: "Software", scene: "software", glow: "#13306a", slugs: ["sistemas-web"] },
  { id: "apps", label: "Aplicaciones móviles", tag: "Apps", scene: "apps", glow: "#183f7a", slugs: ["aplicaciones-moviles"] },
  { id: "automatizacion", label: "Automatización", tag: "Flujos", scene: "flows", glow: "#0f3a5e", slugs: ["automatizacion"] },
  { id: "ia", label: "Inteligencia artificial", tag: "IA", scene: "ai", glow: "#1b3d80", slugs: ["inteligencia-artificial"] },
  { id: "complementos", label: "Complementos", tag: "APIs · QA · SEO", scene: "extras", glow: "#13306a", slugs: ["integraciones", "auditoria-qa", "seo"] },
];

const galleryChapters: GalleryChapter[] = serviceChapters.map((chapter, index) => {
  const items = chapter.slugs.map((slug) => {
    const service = services.find((entry) => entry.slug === slug);
    if (!service) throw new Error(`Servicio desconocido en la galería: ${slug}`);
    return service;
  });
  return {
    id: chapter.id,
    n: String(index + 1).padStart(2, "0"),
    label: chapter.label,
    tag: chapter.tag,
    scene: chapter.scene,
    glow: chapter.glow,
    short: items[0].short,
    // Multi-service chapters list one strength of each service; single ones show its three.
    bullets: items.length > 1 ? items.map((item) => item.bullets[0]) : items[0].bullets,
    links: items.map((item) => ({ slug: item.slug, title: item.title })),
  };
});

export function V6Services() {
  return (
    <section id="servicios" className={styles.section} data-motion="off" aria-labelledby="v6-services-title">
      <div className={styles.servicesHead} data-v6-lane="">
        <div>
          <Kicker n="02">Servicios</Kicker>
          <h2 id="v6-services-title" className={styles.h2} data-v6-avoid="h2" data-v6-r="">
            Lo que imaginas, <Em>lo construimos.</Em>
          </h2>
        </div>
        <p className={styles.lede} data-v6-r="">
          Un mismo equipo para la página, el sistema, la app y el flujo que los conecta, con un alcance y unos
          entregables definidos para cada servicio.
        </p>
      </div>
      <ServiceGallery chapters={galleryChapters} />
    </section>
  );
}

export function V6Lab() {
  return (
    <section
      id="laboratorio"
      className={styles.section}
      data-v6-section="lab"
      data-motion="off"
      aria-labelledby="v6-lab-title"
    >
      <div className={styles.labHead} data-v6-lane="">
        <Kicker n="03">Laboratorio digital</Kicker>
        <h2 id="v6-lab-title" className={styles.h2} data-v6-avoid="h2">
          Mira cómo <Em>toma forma.</Em>
        </h2>
        <p className={styles.lede}>
          Elige una variante y mira cómo cambia su estructura. Los datos de cada una corresponden a este mismo
          sitio, no a un cliente.
        </p>
      </div>
      <DigitalLab />
    </section>
  );
}

const sectorTags = ["Comercio", "Movilidad", "Logística", "Servicios", "Empresas", "Emprendimiento"];

/**
 * NEXO-V6-P4-A: «Proyectos destacados» presenta el catálogo completo del portafolio en
 * cuatro carpetas. La pertenencia sale del filtro de cada referencia en projects.ts (la
 * fuente única); aquí solo se fija el nombre de cada carpeta y qué proyecto va delante.
 */
const folderPlan: readonly {
  id: string;
  index: string;
  label: string;
  filter: PortfolioProject["filter"];
  noun: readonly [string, string];
  lead?: readonly string[];
}[] = [
  { id: "carpeta-web", index: "01", label: "Desarrollo web", filter: "sitios-web", noun: ["proyecto", "proyectos"], lead: ["centro-psicologico-dharma", "sweets-by-kate", "llevaki-web"] },
  { id: "carpeta-apps", index: "02", label: "Aplicaciones móviles", filter: "apps", noun: ["proyecto", "proyectos"], lead: ["llevaki", "llevaki-rider", "llevaki-negocios", "mouly-inventarios"] },
  { id: "carpeta-sistemas", index: "03", label: "Sistemas empresariales", filter: "sistemas", noun: ["proyecto", "proyectos"] },
  { id: "carpeta-concepto", index: "04", label: "Estudio conceptual", filter: "conceptos", noun: ["referencia", "referencias"] },
];

/** Distingue proyectos reales, entornos Demo y exploraciones conceptuales. */
function natureTag(project: PortfolioProject) {
  if (project.presentation === "concept") return "Concepto";
  if (/demo/i.test(project.nature)) return "Entorno demo";
  return "Proyecto real";
}

const projectFolders: ProjectFolder[] = folderPlan.map((plan) => {
  const rank = (id: string) => {
    const at = plan.lead?.indexOf(id) ?? -1;
    return at < 0 ? Number.MAX_SAFE_INTEGER : at;
  };
  const members = portfolioProjects
    .filter((project) => project.filter === plan.filter)
    .sort((a, b) => rank(a.id) - rank(b.id));
  return {
    id: plan.id,
    index: plan.index,
    label: plan.label,
    meta: `${members.length} ${plan.noun[members.length === 1 ? 0 : 1]}`,
    projects: members.map((project) => ({
      id: project.id,
      name: project.name,
      category: project.category,
      tag: natureTag(project),
      description: project.nature,
      href: `/portafolio#proyecto-${project.id}`,
      image: project.image ? { src: project.image.src, width: project.image.width, height: project.image.height } : undefined,
      layout: !project.image ? "visual" : project.presentation === "mobile-app" ? "portrait" : "landscape",
    })),
  };
});

export function V6Material() {
  return (
    <section
      id="portafolio"
      className={styles.section}
      data-v6-section="material"
      data-motion="off"
      aria-labelledby="v6-material-title"
    >
      <div className={folderStyles.block} id="material">
        <div className={folderStyles.head}>
          <div>
            <Kicker n="04">Proyectos destacados</Kicker>
            <h2 id="v6-material-title" className={styles.h2} data-v6-r="">
              Transformamos ideas en <Em>soluciones digitales.</Em>
            </h2>
          </div>
          <div className={folderStyles.headAside}>
            <p className={styles.lede} data-v6-r="">
              Explora algunos de los proyectos desarrollados por Nexo Digital Studio.
            </p>
            <p className={styles.more}>
              <Link className={styles.textLink} href="/portafolio">
                Ver el portafolio completo →
              </Link>
            </p>
          </div>
        </div>
        <ProjectFolders folders={projectFolders} conceptVisual={<PortfolioPreview />} />
      </div>
      <div className={styles.split} id="soluciones">
        <div className={styles.splitHead}>
          <h3 className={styles.h3} data-v6-r="">
            Soluciones por sector
          </h3>
          <p className={styles.small}>Puntos de partida habituales. El alcance se define en cada conversación.</p>
        </div>
        <ul className={styles.rows} aria-label="Soluciones por sector">
          {industries.map((industry, index) => (
            <li key={industry.title} className={styles.row} data-v6-r="">
              <span className={styles.rowLabel}>{sectorTags[index] ?? "Sector"}</span>
              <span className={styles.rowBody}>
                <Link className={styles.rowTitle} href="/soluciones">
                  {industry.title}
                </Link>
                <span className={styles.rowText}>{industry.text}</span>
              </span>
              <span className={styles.rowValue} aria-hidden="true">
                →
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * NEXO-V6-P3: principios de trabajo del estudio, en lugar de las antiguas medidas
 * técnicas de la página. Son compromisos de método, no certificaciones ni métricas.
 */
const standards = [
  ["Alto rendimiento", "Experiencias optimizadas para una navegación rápida."],
  ["Seguridad", "Buenas prácticas de protección de sistemas e información."],
  ["Diseño adaptable", "Interfaces pensadas para distintos dispositivos."],
  ["Escalabilidad", "Soluciones preparadas para evolucionar."],
  ["Accesibilidad", "Experiencias digitales claras e inclusivas."],
  ["Ingeniería de software", "Arquitectura sólida y código mantenible."],
] as const;

export function V6Process() {
  return (
    <section id="metodologia" className={styles.section} data-motion="off" aria-labelledby="v6-process-title">
      <div className={styles.split} id="proceso">
        <div className={styles.splitHead}>
          <Kicker n="05">Proceso de trabajo</Kicker>
          <h2 id="v6-process-title" className={styles.h2} data-v6-r="">
            Un camino claro, <Em>sin atajos.</Em>
          </h2>
          <p className={styles.lede} data-v6-r="">
            Escuchar, definir, construir, probar y entregar. Cada etapa deja algo revisable antes de pasar a la
            siguiente.
          </p>
        </div>
        <ol className={styles.rows} aria-label="Etapas de trabajo">
          {processSteps.map((step, index) => (
            <li key={step.title} className={styles.row} data-v6-r="">
              <span className={styles.rowLabel}>Etapa {String(index + 1).padStart(2, "0")}</span>
              <span className={styles.rowBody}>
                <span className={styles.rowTitle}>{step.title}</span>
                <span className={styles.rowText}>{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function V6Standards() {
  return (
    <section
      id="estandares"
      className={styles.section}
      data-v6-section="standards"
      data-motion="off"
      aria-labelledby="v6-standards-title"
    >
      <div className={styles.standardsHead}>
        <Kicker n="—">Nuestros estándares de desarrollo</Kicker>
        <h2 id="v6-standards-title" className={styles.h2} data-v6-r="">
          Diseñamos para destacar. <Em>Desarrollamos para durar.</Em>
        </h2>
        <p className={styles.lede} data-v6-r="">
          Cada proyecto combina diseño, ingeniería y atención a los detalles.
        </p>
      </div>
      <ol className={styles.standards} aria-label="Nuestros estándares de desarrollo">
        {standards.map(([title, text], index) => (
          <li key={title} className={styles.standard} data-v6-r="" data-v6-standard="">
            <span className={styles.standardN} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className={styles.standardTitle}>{title}</h3>
            <p className={styles.standardText}>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function V6Reviews({ reviews, submissionEnabled }: { reviews: PublishedReview[]; submissionEnabled: boolean }) {
  return (
    <section id="resenas" className={styles.section} data-motion="off" aria-labelledby="resenas-heading">
      <div className={styles.split}>
        <div className={styles.splitHead}>
          <Kicker n="—">Reseñas</Kicker>
          <h2 id="resenas-heading" className={styles.h2}>
            Tu experiencia <Em>también cuenta.</Em>
          </h2>
          <p className={styles.lede}>
            Si trabajaste con Nexo Digital Studio, cuéntanos cómo fue la experiencia. Nos interesa conocer lo que
            funcionó y lo que podemos mejorar.
          </p>
          <p className={styles.small}>
            Las opiniones pasan por revisión antes de publicarse. Solo mostramos testimonios reales autorizados por
            quienes los escribieron.
          </p>
        </div>
        {/* Same component, API and moderation flow; the dark skin the interior pages already use. */}
        <ReviewForm enabled={submissionEnabled} skin={darkReviewFormSkin} />
      </div>
      <div className={styles.split}>
        <div className={styles.splitHead}>
          <h3 className={styles.h3}>Reseñas publicadas</h3>
          <p className={styles.small}>Solo se publican reseñas con consentimiento y después de una moderación.</p>
        </div>
        {reviews.length > 0 ? (
          <ul className={styles.rows} aria-label="Reseñas publicadas">
            {reviews.map((review) => (
              <li key={review.id} className={styles.row}>
                <figure className={styles.review}>
                  <span className={styles.rowLabel} role="img" aria-label={`${review.rating} de 5 estrellas`}>
                    {"★".repeat(review.rating)}
                    <span aria-hidden="true" className={styles.starOff}>
                      {"★".repeat(5 - review.rating)}
                    </span>
                  </span>
                  <blockquote className={styles.rowText}>“{review.comment}”</blockquote>
                  <figcaption className={styles.rowNote}>
                    <strong>{review.displayName}</strong>
                    {review.organization ? <span> · {review.organization}</span> : null}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Las reseñas aprobadas aparecerán aquí.</p>
        )}
      </div>
    </section>
  );
}

export function V6Questions() {
  return (
    <section id="preguntas" className={styles.section} data-motion="off" aria-labelledby="v6-faq-title">
      <div className={styles.split}>
        <div className={styles.splitHead}>
          <Kicker n="—">Preguntas frecuentes</Kicker>
          <h2 id="v6-faq-title" className={styles.h2} data-v6-r="">
            Antes de <Em>empezar.</Em>
          </h2>
          <p className={styles.lede} data-v6-r="">
            Lo esencial para dar el primer paso con una idea más clara.
          </p>
        </div>
        <div className={styles.faq}>
          {faqQuestions.map(([question, answer]) => (
            <details key={question} className={styles.faqItem}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// Same destinations as the interior footer (ProposalFooter).
const footerLinks = [
  ["/#servicios", "Servicios"],
  ["/soluciones", "Soluciones"],
  ["/nosotros", "Nosotros"],
  ["/portafolio", "Portafolio"],
  ["/#resenas", "Reseñas"],
  ["/blog", "Blog"],
  ["/contacto", "Contacto"],
] as const;

export function V6Close({ variant }: { variant: V6Variant }) {
  return (
    <section id="conversemos" className={styles.close} data-motion="off" aria-labelledby="v6-close-title">
      <div className={styles.closeGrid} id="contacto">
        <div>
          <Kicker n="06">Contacto</Kicker>
          <h2 id="v6-close-title" className={styles.h2} data-v6-r="">
            Tu siguiente proyecto <Em>empieza aquí.</Em>
          </h2>
          <p className={styles.small} data-v6-r="">
            Cotización sin compromiso. Abrimos WhatsApp con tu mensaje listo para que lo revises y decidas
            enviarlo.
          </p>
        </div>
        <div className={styles.closeActions}>
          <a className={styles.button} href={QUOTE_URL} {...external}>
            <Cta mark="↗">Cotizar proyecto</Cta>
            <span className={styles.srOnly}> (abre WhatsApp en una pestaña nueva)</span>
          </a>
          <Link className={styles.buttonGhost} href="/contacto">
            <Cta mark="→">Preparar mi solicitud</Cta>
          </Link>
        </div>
      </div>
      <footer className={styles.footer}>
        <Link href="/" className={styles.footerBrand} aria-label="Nexo Digital Studio, ir al inicio del sitio">
          <NexoWordmark className={styles.logo} />
        </Link>
        <p>© {new Date().getFullYear()} Nexo Digital Studio · Ecuador</p>
        <nav aria-label="Pie de página">
          {footerLinks.map(([href, label]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>
        <p>{variant === "home" ? "Ecuador · Atención online" : "Prototipo V6 · vista previa no indexada"}</p>
      </footer>
      <Wordmark variant="close" />
    </section>
  );
}
