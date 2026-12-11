import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PortfolioPreview } from "@/components/proposal/product-previews";
import { whatsappUrl } from "@/lib/content";
import { ProjectCarousel, type CarouselProject, type ResolvedAction } from "./project-carousel";
import { portfolioProjects, type ProjectAction } from "./projects";
import styles from "./portfolio-sections.module.css";

const resolve = (action: ProjectAction): ResolvedAction => {
  if (action.whatsapp) return { label: action.label, href: whatsappUrl(action.whatsapp), external: true };
  const href = action.href ?? "/contacto";
  return { label: action.label, href, external: /^https?:\/\//.test(href) };
};

export function PortfolioProjects() {
  const projects: CarouselProject[] = portfolioProjects.map((project) => ({
    ...project,
    primary: resolve(project.action),
    second: project.secondary ? resolve(project.secondary) : undefined,
  }));

  return (
    <section id="proyectos" className={styles.projects} aria-labelledby="portfolio-reference-title">
      <div className="proposal-container">
        <header className={styles.head}>
          <p className={styles.eyebrow}>Proyectos destacados</p>
          <h2 id="portfolio-reference-title">Tecnología en contexto.</h2>
          <p className={styles.lead}>
            Aplicaciones móviles, sistemas y sitios web desarrollados por el estudio, junto con un entorno Demo y una exploración conceptual. Las capturas muestran interfaces reales y no acreditan métricas ni resultados comerciales.
          </p>
        </header>
        <ProjectCarousel projects={projects} conceptVisual={<PortfolioPreview />} />

        <div className={styles.criteria} aria-labelledby="portfolio-criteria-title">
          <h3 id="portfolio-criteria-title">Qué observar en una solución digital.</h3>
          <dl>
            <div>
              <dt>El problema</dt>
              <dd>Qué tarea, proceso o experiencia necesita mejorar el negocio.</dd>
            </div>
            <div>
              <dt>La experiencia</dt>
              <dd>Cómo las pantallas y los recorridos ayudan a realizar esa tarea con claridad.</dd>
            </div>
            <div>
              <dt>La validación</dt>
              <dd>Qué pruebas y criterios de aceptación se necesitan antes de poner un producto en operación.</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

const solutions = [
  {
    index: "01",
    title: "Sitios web y landing pages",
    problem: "Necesito presentar mi negocio con claridad y facilitar que me contacten.",
    answer: "Sitios corporativos y catálogos digitales rápidos y accesibles, como Centro Psicológico Dharma o Sweets by Kate.",
    href: "/servicios/sitios-corporativos",
    link: "Explorar sitios web",
  },
  {
    index: "02",
    title: "Sistemas web a medida",
    problem: "Mis procesos viven en hojas de cálculo, mensajes y tareas repetidas.",
    answer: "Paneles administrativos para inventario, ventas, clientes o reportes, como la referencia de ORVENTI.",
    href: "/servicios/sistemas-web",
    link: "Explorar sistemas web",
  },
  {
    index: "03",
    title: "Plataformas y aplicaciones móviles",
    problem: "Quiero conectar clientes, comercios o equipos desde el celular.",
    answer: "Experiencias móviles para pedidos, logística o gestión, como el ecosistema LlevaKí o Mouly Inventarios.",
    href: "/servicios/aplicaciones-moviles",
    link: "Explorar aplicaciones móviles",
  },
  {
    index: "04",
    title: "Automatización e integraciones",
    problem: "Mi equipo copia datos entre herramientas todos los días.",
    answer: "Flujos automatizados e integraciones entre sistemas para reducir tareas manuales.",
    href: "/servicios/automatizacion",
    link: "Explorar automatización",
  },
] as const;

export function PortfolioSolutions() {
  return (
    <section className={styles.solutions} aria-labelledby="portfolio-solutions-title">
      <div className="proposal-container">
        <header className={styles.splitHead}>
          <div>
            <p className={styles.eyebrow}>Exploración de soluciones</p>
            <h2 id="portfolio-solutions-title">Del reto a la solución adecuada.</h2>
          </div>
          <p className={styles.lead}>No necesitas elegir una tecnología. Empieza por el problema y te ayudamos a definir qué tipo de producto conviene construir.</p>
        </header>
        <ol className={styles.solutionList}>
          {solutions.map((solution) => (
            <li key={solution.index} className={styles.solution}>
              <span className={styles.solutionIndex} aria-hidden="true">
                {solution.index}
              </span>
              <h3>{solution.title}</h3>
              <p className={styles.problem}>
                <span className="tw:sr-only">Reto: </span>“{solution.problem}”
              </p>
              <p className={styles.answer}>{solution.answer}</p>
              <Link className={styles.solutionLink} href={solution.href}>
                {solution.link} <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const steps = [
  { verb: "Analizamos", text: "Escuchamos la necesidad, los objetivos, los usuarios y las restricciones del proyecto." },
  { verb: "Diseñamos", text: "Definimos la solución, los recorridos, el alcance y los criterios de aceptación." },
  { verb: "Desarrollamos", text: "Construimos por etapas, con revisiones técnicas y funcionales en cada avance." },
  { verb: "Validamos", text: "Probamos los recorridos principales antes de la entrega y documentamos lo construido." },
] as const;

export function PortfolioMethodology() {
  return (
    <section className={styles.method} aria-labelledby="portfolio-method-title" data-motion="off">
      <div className="proposal-container">
        <header className={styles.methodHead}>
          <p className={styles.eyebrow}>
            Enfoque de trabajo · Analizamos <span aria-hidden="true">→</span> Diseñamos <span aria-hidden="true">→</span> Desarrollamos{" "}
            <span aria-hidden="true">→</span> Validamos
          </p>
          <h2 id="portfolio-method-title">Un proceso claro, de la idea a la entrega.</h2>
        </header>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.verb} className={styles.step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.stepVerb} data-verb={step.verb}>
                <span className={styles.stepMask}>
                  <span>{step.verb}</span>
                </span>
              </h3>
              <p className={styles.stepText}>{step.text}</p>
            </li>
          ))}
        </ol>
        <aside className={styles.cases} aria-labelledby="portfolio-cases-title">
          <h3 id="portfolio-cases-title">Casos de estudio reales.</h3>
          <div>
            <p>Cuando haya un caso listo, aquí se presentarán el contexto del problema, las decisiones de diseño e ingeniería y las evidencias que podamos publicar.</p>
            <p>Esta sección permanece en preparación hasta contar con material real y autorización de publicación.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
