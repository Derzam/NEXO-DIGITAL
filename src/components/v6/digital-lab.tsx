"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { labVariants } from "./lab-variants";
import styles from "./v6.module.css";

const DRAW_MS = 2000;
const noop = () => () => {};

/**
 * Laboratorio digital: un único <path> cuyo trazo, grosor, nombre y datos cambian
 * juntos. Sin JavaScript se muestra la variante Web dibujada y los datos de las
 * tres variantes; con movimiento reducido, el dibujo aparece completo.
 */
export function DigitalLab() {
  // false during SSR and hydration, true once the client has taken over.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const [active, setActive] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const animation = useRef<Animation | null>(null);
  const entered = useRef(false);
  const variant = labVariants[active];

  // Draws the active path. Earlier drawings are cancelled first.
  useEffect(() => {
    const path = pathRef.current;
    const frame = frameRef.current;
    if (!ready || !path || !frame) return;
    animation.current?.cancel();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof path.animate !== "function") {
      path.style.strokeDasharray = "";
      path.style.strokeDashoffset = "";
      return;
    }
    const length = Math.ceil(path.getTotalLength());
    path.style.strokeDasharray = `${length} ${length}`;
    path.style.strokeDashoffset = String(length);
    const draw = () => {
      animation.current?.cancel();
      animation.current = path.animate(
        [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
        { duration: DRAW_MS, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" },
      );
      path.dataset.drawn = "true";
    };
    if (entered.current) {
      draw();
      return;
    }
    // First entry into view plays once; later selections redraw immediately.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        entered.current = true;
        observer.disconnect();
        draw();
      },
      { threshold: 0.35 },
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, [ready, active]);

  useEffect(() => () => animation.current?.cancel(), []);

  // P2: the server markup carries the no-JS layout (all three variants), which is
  // taller than the interactive one. When the page opens on a fragment below the Lab
  // (/#resenas, /#preguntas…), the browser has already scrolled with the taller layout,
  // so re-anchor that target right after hydration swaps the layout, and once more when
  // the web fonts and the page finish loading. Any user scroll intent ends it at once.
  useEffect(() => {
    if (!ready) return;
    const frame = frameRef.current;
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!frame || !target) return;
    if (!(frame.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    let active = true;
    const intents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const stop = () => {
      active = false;
    };
    const anchor = () => {
      if (active) target.scrollIntoView({ block: "start", behavior: "instant" });
    };
    intents.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    window.addEventListener("load", anchor);
    anchor();
    document.fonts?.ready.then(() => requestAnimationFrame(anchor));
    const limit = window.setTimeout(stop, 4000);
    return () => {
      stop();
      window.clearTimeout(limit);
      intents.forEach((type) => window.removeEventListener(type, stop));
      window.removeEventListener("load", anchor);
    };
  }, [ready]);

  return (
    <div className={styles.lab} data-v6-lane="" data-v6-avoid="lab">
      <div className={styles.labControls} role="group" aria-label="Variantes del laboratorio" hidden={!ready}>
        {labVariants.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={styles.labButton}
            aria-pressed={index === active}
            aria-controls="v6-lab-panel"
            data-variant={item.id}
            onClick={() => setActive(index)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div id="v6-lab-panel" className={styles.labPanel} data-variant={variant.id}>
        <div className={styles.labFrame} ref={frameRef}>
          <svg
            className={styles.labSvg}
            viewBox="0 0 640 360"
            role="img"
            aria-labelledby="v6-lab-svg-title"
          >
            <title id="v6-lab-svg-title">{`Dibujo de línea: ${variant.name}. ${variant.summary}`}</title>
            <path
              ref={pathRef}
              key={variant.id}
              className={styles.labPath}
              d={variant.d}
              strokeWidth={variant.strokeWidth}
              data-v6-lab-path={variant.id}
            />
            {variant.labels.map((label) => (
              <text key={label.text} x={label.x} y={label.y} className={styles.labLabel} textAnchor="middle">
                {label.text}
              </text>
            ))}
          </svg>
        </div>
        <div className={styles.labCopy}>
          <p className={styles.labStatus} aria-live="polite" data-v6-lab-name={variant.id}>
            <span className={styles.label}>{ready ? "Variante" : "Ejemplo"}</span>
            <strong>{variant.name}</strong>
            <span>{variant.title}</span>
          </p>
          {ready ? (
            <ul className={styles.labFacts} data-v6-lab-facts={variant.id}>
              {variant.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          ) : (
            <div className={styles.labAll}>
              {labVariants.map((item) => (
                <div key={item.id}>
                  <h3 className={styles.labAllTitle}>{item.name}</h3>
                  <ul className={styles.labFacts}>
                    {item.facts.map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
