import Image from "next/image";
import type { CSSProperties } from "react";
import styles from "./service-scenes.module.css";

export type GalleryScene = "web" | "software" | "apps" | "flows" | "ai" | "extras";

/**
 * NEXO-V6-P4-B-R1 · one scene per service family, built from the studio's own authorised captures
 * (public/images/projects, the same files as the portfolio) and from SVG/CSS drawings. No stock.
 *
 * Every movement is driven by three custom properties the gallery writes on each chapter while the
 * page scrolls (see service-gallery.tsx), so it is scrubbed, reversible and never time-based:
 *   --sg-local  −1…1  chapter position against the stage (0 = centred)
 *   --sg-near    0…1  closeness to the centre (1 = on stage)
 *   --sg-flow    0…1  progress through the chapter while it is on stage
 * Without JavaScript or with reduced motion the defaults draw each scene at rest, complete.
 */
export function Scene({ kind }: { kind: GalleryScene }) {
  switch (kind) {
    case "web":
      return <WebScene />;
    case "software":
      return <SoftwareScene />;
    case "apps":
      return <AppsScene />;
    case "flows":
      return <FlowScene />;
    case "ai":
      return <AiScene />;
    case "extras":
      return <ExtrasScene />;
  }
}

/** Shared browser chrome: three lights and an address field (only real, published domains). */
function BrowserBar({ address }: { address: string }) {
  return (
    <span className={styles.browserBar}>
      <i />
      <i />
      <i />
      <b className={styles.address}>{address}</b>
    </span>
  );
}

/* 01 — Desarrollo web: two delivered sites as floating browser windows in depth. */
function WebScene() {
  return (
    <div className={`${styles.scene} ${styles.web}`}>
      <span className={styles.floor} />
      <figure className={`${styles.window} ${styles.webBack}`}>
        <BrowserBar address="sweetsbykatenj.com" />
        <span className={styles.viewport}>
          <Image fetchPriority="low" src="/images/projects/sweets-by-kate.webp" alt="" width={1896} height={842} sizes="(min-width: 1024px) 30vw, 70vw" />
        </span>
      </figure>
      <figure className={`${styles.window} ${styles.webFront}`}>
        <BrowserBar address="centropsicologicodharma.com" />
        <span className={`${styles.viewport} ${styles.scrolling}`}>
          <Image fetchPriority="low" src="/images/projects/centro-psicologico-dharma.webp" alt="" width={1901} height={912} sizes="(min-width: 1024px) 36vw, 80vw" />
        </span>
      </figure>
      <span className={`${styles.tag} ${styles.webTag}`}>Proyectos reales del portafolio</span>
    </div>
  );
}

/* 02 — Software empresarial: ORVENTI (demo) as the admin core, Mouly and reports as modules. */
function SoftwareScene() {
  const bars = [0.42, 0.66, 0.5, 0.82, 0.6, 0.94, 0.74];
  return (
    <div className={`${styles.scene} ${styles.software}`}>
      <span className={styles.floor} />
      <svg className={styles.softLinks} viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M 74 30 C 76 28, 77 26, 78 24" />
        <path d="M 62 54 C 66 62, 76 60, 80 68" />
        <path d="M 26 54 C 24 60, 22 62, 22 66" />
      </svg>
      <figure className={`${styles.window} ${styles.softCore}`}>
        <BrowserBar address="ORVENTI · entorno Demo" />
        <span className={styles.viewport}>
          <Image fetchPriority="low" src="/images/projects/orventi.webp" alt="" width={1600} height={757} sizes="(min-width: 1024px) 38vw, 82vw" />
        </span>
        <b className={styles.demoBadge}>Demo · datos de prueba</b>
      </figure>
      <figure className={`${styles.module} ${styles.softMouly}`}>
        <span className={styles.moduleHead}>Mouly · recepción</span>
        <span className={styles.moulyScreen}>
          <Image fetchPriority="low" src="/images/projects/mouly-inventarios.webp" alt="" width={714} height={1352} sizes="120px" />
        </span>
      </figure>
      <figure className={`${styles.module} ${styles.softReport}`}>
        <span className={styles.moduleHead}>Reportes</span>
        <span className={styles.bars}>
          {bars.map((h, i) => (
            <i key={i} style={{ "--h": h, "--i": i } as CSSProperties} />
          ))}
        </span>
      </figure>
      <figure className={`${styles.module} ${styles.softStock}`}>
        <span className={styles.moduleHead}>Inventario</span>
        <span className={styles.stockRows}>
          <i style={{ "--w": 0.86 } as CSSProperties} />
          <i style={{ "--w": 0.58 } as CSSProperties} />
          <i style={{ "--w": 0.34 } as CSSProperties} data-low="" />
        </span>
      </figure>
    </div>
  );
}

/* 03 — Aplicaciones móviles: the three LlevaKí apps in detailed devices, original proportions. */
function AppsScene() {
  const phones = [
    { key: "rider", src: "/images/projects/llevaki-rider.webp", w: 714, h: 1430, label: "Rider" },
    { key: "delivery", src: "/images/projects/llevaki-delivery.webp", w: 714, h: 1371, label: "Delivery" },
    { key: "negocios", src: "/images/projects/llevaki-negocios.webp", w: 714, h: 1431, label: "Negocios" },
  ];
  return (
    <div className={`${styles.scene} ${styles.apps}`}>
      <span className={styles.floor} />
      {phones.map((phone, i) => (
        <figure key={phone.key} className={styles.device} data-slot={i}>
          <span className={styles.deviceFrame}>
            <span className={styles.deviceScreen} style={{ aspectRatio: `${phone.w} / ${phone.h}` }}>
              <Image fetchPriority="low" src={phone.src} alt="" width={phone.w} height={phone.h} sizes="(min-width: 1024px) 14vw, 30vw" />
              <i className={styles.island} />
              <i className={styles.glare} />
            </span>
          </span>
          <figcaption className={styles.deviceLabel}>LlevaKí {phone.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/* 04 — Automatización: an illustrative workflow; data packets travel with the scroll. */
function FlowScene() {
  const steps = [
    { title: "Evento", detail: "Nuevo formulario", icon: "M5 12h4l2-5 3 10 2-5h3" },
    { title: "Procesamiento", detail: "Ordena los datos", icon: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-4v2m0 12v2m8-8h-2M6 12H4m13.7-5.7-1.4 1.4M7.7 16.3l-1.4 1.4m0-11.4 1.4 1.4m8.6 8.6 1.4 1.4" },
    { title: "Validación", detail: "Revisa los campos", icon: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zm-3 9 2 2 4-4" },
    { title: "Acción", detail: "Envía el aviso", icon: "M4 12l16-8-6 16-2-7-8-1z" },
  ];
  return (
    <div className={`${styles.scene} ${styles.flows}`}>
      <span className={styles.floor} />
      <div className={styles.flowBoard}>
        <span className={styles.flowTrack}>
          <i className={styles.flowFill} />
          {[0, 1, 2].map((p) => (
            <b key={p} className={styles.packet} style={{ "--p": p } as CSSProperties} />
          ))}
        </span>
        <ol className={styles.flowSteps}>
          {steps.map((step, i) => (
            <li key={step.title} className={styles.flowNode} style={{ "--i": i } as CSSProperties}>
              <span className={styles.flowIcon}>
                <svg viewBox="0 0 24 24">
                  <path d={step.icon} />
                </svg>
              </span>
              <span className={styles.flowIndex}>0{i + 1}</span>
              <strong>{step.title}</strong>
              <span>{step.detail}</span>
            </li>
          ))}
        </ol>
      </div>
      <figure className={styles.terminal}>
        <span className={styles.terminalHead}>
          <i />
          <i />
          <i />
          Ejecución de ejemplo
        </span>
        <span className={styles.flowLog}>
          <i>
            <b>01</b> evento · formulario recibido
          </i>
          <i>
            <b>02</b> datos normalizados (nombre, correo, mensaje)
          </i>
          <i>
            <b>03</b> validación correcta · sin duplicados
          </i>
          <i>
            <b>04</b> aviso enviado al equipo
          </i>
        </span>
      </figure>
      <span className={`${styles.tag} ${styles.flowTag}`}>Ejemplo ilustrativo</span>
    </div>
  );
}

/* 05 — Inteligencia artificial: a layered neural core and an illustrative conversation. */
function AiScene() {
  // Outer nodes on three orbits (angle in degrees, orbit radius in viewBox units).
  const nodes = [
    [12, 138], [64, 138], [118, 138], [172, 138], [226, 138], [290, 138],
    [36, 104], [100, 104], [160, 104], [214, 104], [268, 104], [330, 104],
    [0, 70], [90, 70], [180, 70], [270, 70],
  ] as const;
  const point = (a: number, r: number) => [200 + r * Math.cos((a * Math.PI) / 180), 160 + r * 0.42 * Math.sin((a * Math.PI) / 180)];
  return (
    <div className={`${styles.scene} ${styles.ai}`}>
      <svg className={styles.neural} viewBox="0 0 400 320">
        <defs>
          <radialGradient id="sg-core" cx="50%" cy="42%" r="60%">
            <stop offset="0" stopColor="#e9f6ff" />
            <stop offset="0.28" stopColor="#77cfff" />
            <stop offset="0.62" stopColor="#2164e8" />
            <stop offset="1" stopColor="#0b1d3f" />
          </radialGradient>
          <radialGradient id="sg-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#357df4" stopOpacity="0.55" />
            <stop offset="1" stopColor="#357df4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="200" cy="160" rx="170" ry="96" fill="url(#sg-halo)" />
        <g className={styles.orbits}>
          <ellipse cx="200" cy="160" rx="138" ry="58" />
          <ellipse cx="200" cy="160" rx="104" ry="44" />
          <ellipse cx="200" cy="160" rx="70" ry="29" />
        </g>
        <g className={styles.synapses}>
          {nodes.map(([a, r], i) => {
            const [x, y] = point(a, r);
            return <path key={i} d={`M200 160 Q ${(200 + x) / 2} ${(160 + y) / 2 - 18} ${x} ${y}`} style={{ "--i": i } as CSSProperties} />;
          })}
        </g>
        <g className={styles.spin}>
          {nodes.map(([a, r], i) => {
            const [x, y] = point(a, r);
            return <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 4.2 : 2.6} style={{ "--i": i } as CSSProperties} />;
          })}
        </g>
        <circle cx="200" cy="160" r="40" fill="url(#sg-core)" className={styles.core} />
        <g className={styles.coreRings}>
          <circle cx="200" cy="160" r="50" />
          <circle cx="200" cy="160" r="58" />
        </g>
      </svg>
      <div className={styles.chat}>
        <span className={styles.chatLabel}>Conversación ilustrativa</span>
        <p className={styles.ask}>¿Tienen horarios el sábado?</p>
        <p className={styles.thinking}>
          <i />
          <i />
          <i />
        </p>
        <p className={styles.answer}>Sí: de 9:00 a 13:00. ¿Te reservo una cita?</p>
      </div>
    </div>
  );
}

/* 06 — Integraciones, QA y SEO: three connected modules that show their job. */
function ExtrasScene() {
  const checks = ["Formulario de contacto", "Navegación con teclado", "Contraste AA", "Carga en móvil"];
  return (
    <div className={`${styles.scene} ${styles.extras}`}>
      <span className={styles.floor} />
      <svg className={styles.extraLinks} viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M 43 22 L 55 22" />
        <path d="M 22 42 C 22 52, 26 56, 30 62" />
        <path d="M 78 52 C 78 56, 74 58, 70 62" />
      </svg>
      <figure className={`${styles.module} ${styles.apiCard}`}>
        <span className={styles.moduleHead}>
          <b className={styles.chip}>API</b> Intercambio de datos
        </span>
        <code className={styles.code}>
          <span>
            <em>POST</em> /pedidos
          </span>
          <span>{'{ "id": 1042,'}</span>
          <span>{'  "estado": "listo" }'}</span>
          <span className={styles.ok}>200 OK</span>
        </code>
      </figure>
      <figure className={`${styles.module} ${styles.qaCard}`}>
        <span className={styles.moduleHead}>
          <b className={styles.chip}>QA</b> Validación y pruebas
        </span>
        <ul className={styles.checks}>
          {checks.map((check, i) => (
            <li key={check} style={{ "--i": i } as CSSProperties}>
              <i />
              {check}
            </li>
          ))}
        </ul>
      </figure>
      <figure className={`${styles.module} ${styles.seoCard}`}>
        <span className={styles.moduleHead}>
          <b className={styles.chip}>SEO</b> Estructura y optimización
        </span>
        <span className={styles.serp}>
          <small>nexodigitalstudio.net › servicios</small>
          <strong>Desarrollo web y software a medida</strong>
          <span>Sitios, sistemas y apps con estructura clara…</span>
        </span>
        <span className={styles.outline}>
          <i data-lv="1">h1</i>
          <i data-lv="2">h2</i>
          <i data-lv="2">h2</i>
          <i data-lv="3">h3</i>
        </span>
      </figure>
      <b className={styles.extraPacket} />
    </div>
  );
}
