import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const pathways = [
  {
    number: "01",
    category: "Presencia digital",
    title: "Necesito una web profesional",
    description: "Una página clara para presentar tu negocio, explicar lo que ofreces y facilitar el contacto con posibles clientes.",
    href: "/servicios/sitios-corporativos",
    linkLabel: "Explorar sitios web",
  },
  {
    number: "02",
    category: "Operación empresarial",
    title: "Quiero ordenar mis procesos",
    description: "Un sistema a medida para gestionar información, coordinar tareas o conectar las herramientas que ya utilizas.",
    href: "/servicios/sistemas-web",
    linkLabel: "Explorar sistemas",
  },
  {
    number: "03",
    category: "Automatización e IA",
    title: "Quiero reducir tareas repetitivas",
    description: "Automatizaciones y asistentes con objetivos definidos, supervisión y una integración adaptada a tu negocio.",
    href: "/servicios/automatizacion",
    linkLabel: "Explorar automatización",
  },
] as const;

export function ServiceDecisionGuide() {
  return (
    <section className="interior-section interior-section-soft" aria-labelledby="decision-guide-title">
      <div className="proposal-container">
        <div className="nds-section-heading">
          <p className="nds-eyebrow">Orientación de proyectos</p>
          <h2 id="decision-guide-title">No necesitas elegir una tecnología. Empieza por tu objetivo.</h2>
          <p className="interior-body">Estas tres rutas te ayudan a identificar por dónde comenzar. El alcance y las herramientas se definen después de comprender tu necesidad.</p>
        </div>
        <div className="nds-decision-grid">
          {pathways.map((pathway) => (
            <article key={pathway.number} className="nds-decision-card">
              <div className="nds-card-topline"><span>{pathway.number}</span><span>{pathway.category}</span></div>
              <h3>{pathway.title}</h3>
              <p>{pathway.description}</p>
              <Link href={pathway.href} className="nds-card-link">
                {pathway.linkLabel} <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
