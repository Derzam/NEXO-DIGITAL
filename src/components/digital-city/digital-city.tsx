import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { industries, whatsappUrl } from "@/lib/content";
import { CityPlan } from "./city-plan";
import styles from "./city.module.css";

// Coordinates share the 900 × 660 architectural plan with the SVG routes.
const districts = [
  { id: "comercio", label: "Comercio", x: 246, y: 136, route: "M450 342H330Q308 342 308 320V225L246 160" },
  { id: "movilidad", label: "Movilidad", x: 654, y: 136, route: "M450 342H570Q592 342 592 320V225L654 160" },
  { id: "logistica", label: "Logística", x: 734, y: 342, route: "M450 342H734" },
  { id: "profesionales", label: "Profesionales", x: 654, y: 539, route: "M470 342V435Q470 451 488 458L654 554" },
  { id: "empresas", label: "Empresas", x: 246, y: 539, route: "M430 342V435Q430 451 412 458L246 554" },
  { id: "emprendimiento", label: "Emprendimiento", x: 166, y: 342, route: "M450 342H166" },
];

export function DigitalCity({ preview = false }: { preview?: boolean }) {
  const Title = preview ? "h1" : "h3";
  const SectorTitle = preview ? "h2" : "h4";

  return (
    <section id="soluciones" className={preview ? `${styles.city} ${styles.preview}` : styles.city} data-motion="off" aria-labelledby="digital-city-title">
      <header>
        <p>Soluciones por sector</p>
        <Title id="digital-city-title" className={styles.title}>Nexo Digital <span>City</span></Title>
      </header>
      <CityPlan>
        <div className={styles.map} aria-hidden="true">
          <Image className={styles.core} src="/digital-city/nexo.webp" alt="" width={240} height={180} unoptimized />
        </div>
        {industries.map(({ title, text }, index) => {
          const { id, label, x, y, route } = districts[index];
          return (
            <div key={id} className={styles.district}>
              <label className={styles.choice} htmlFor={id}>
                <input className={styles.radio} type="radio" name="sector" id={id}
                  defaultChecked={id === "logistica"} aria-label={`${label} · ${title}`} aria-describedby={`${id}-text`} />
                <span className={styles.menu}>{label}</span>
              </label>
              <div className={styles.map} data-city-route={id} aria-hidden="true">
                <svg viewBox="0 0 900 660" className={styles.connection}>
                  <path d={route} />
                </svg>
                <label className={styles.building} htmlFor={id} style={{ left: `${x / 9}%`, top: `${y / 6.6}%` }}>
                  <Image src={`/digital-city/${id}.webp`} alt="" width={600} height={420} unoptimized />
                  <span>{label}</span>
                </label>
              </div>
              <div className={styles.detail} role="group" aria-labelledby={`${id}-title`}>
                <SectorTitle id={`${id}-title`}>{title}</SectorTitle>
                <p id={`${id}-text`}>{text}</p>
                <a href={whatsappUrl(`Hola, me interesa una solución digital para ${title}.`)} target="_blank" rel="noopener noreferrer">
                  Consultar solución <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>
            </div>
          );
        })}
      </CityPlan>
    </section>
  );
}
