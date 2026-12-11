"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./glass-folder-cards.module.css";

/**
 * Glass Folder Cards — adaptado para Nexo Digital Studio (NEXO-V6-P4-A).
 *
 * Origen: «Glassmorphism Folder Cards» de @kedhareswer en 21st.dev
 * (https://21st.dev/@kedhareswer/components/glass-folder-cards), licencia MIT.
 * Aviso completo en THIRD_PARTY_NOTICES.md.
 *
 * Se conserva la geometría original (panel posterior con pestaña, cubierta de cristal
 * con bisagra inferior, hojas de 272 × 184 unidades en un escenario de 340 × 272), sus
 * estados (reposo, inclinación al pasar, apertura en abanico) y el ensamblado de entrada.
 *
 * Cambios respecto del original:
 * - Sin generador procedural de texturas (Canvas, presets, caché y cola rAF): el panel
 *   posterior es CSS y las hojas usan las capturas reales del portafolio.
 * - Sin añadir archivos, menú, renombrar ni papelera: el único control abre y cierra.
 * - Estilos en un módulo CSS único en lugar de un <style> por carpeta.
 * - Tamaño responsive por CSS (variable --gf-k), sin anchura fija en píxeles.
 * - La entrada solo oculta la carpeta cuando hay JavaScript, movimiento permitido y la
 *   carpeta está fuera de la vista; sin JavaScript se ve completa.
 * - El seguimiento del puntero solo se activa con puntero fino (no en táctil).
 * - Etiquetas y nombres accesibles en español.
 */

export type FolderFile = {
  id: string;
  name: string;
  /** Etiqueta breve visible (p. ej. «Entorno demo»). */
  tag: string;
  /** Texto completo para lectores de pantalla (naturaleza del proyecto). */
  description: string;
  href: string;
  /** Captura real. Sin ella se usa `visual`. */
  image?: { src: string; width: number; height: number };
  /** «landscape» llena la hoja; «portrait» se enmarca como smartphone. */
  layout: "landscape" | "portrait" | "visual";
  visual?: React.ReactNode;
};

export type GlassFolderProps = {
  /** Identificador estable: se usa para los ids de aria-controls. */
  id: string;
  label: string;
  /** Segunda línea: el contador. */
  meta: string;
  files: readonly FolderFile[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ids adicionales controlados por la carpeta (p. ej. una bandeja táctil). */
  controls?: string;
  /** Retraso de la entrada, en ms, para escalonar una fila de carpetas. */
  appearDelay?: number;
  /** Posición del reflejo azul del panel posterior (0–100). */
  glow?: number;
  className?: string;
};

// Geometría en unidades del escenario (las del original).
const W = 340;
const H = 272;
const FRONT_TOP = 74;
const FRONT_H = H - FRONT_TOP;
const MAX_VISIBLE = 4;

const BACK_PATH =
  "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z";
const FRONT_PATH =
  `M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 ${FRONT_H - 22}` +
  `A22 22 0 0 1 318 ${FRONT_H}L22 ${FRONT_H}A22 22 0 0 1 0 ${FRONT_H - 22}Z`;

/** Posición en el abanico: −1 … 1 a lo ancho de la pila, 0 con una sola hoja. */
export function fanSlot(index: number, count: number): number {
  return count <= 1 ? 0 : (index / (count - 1)) * 2 - 1;
}

/** PRNG pequeño y determinista (mulberry32): la inclinación de cada hoja sigue a su id. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const REDUCE = "(prefers-reduced-motion: reduce)";
const FINE = "(hover: hover) and (pointer: fine)";

export default function GlassFolder({
  id,
  label,
  meta,
  files,
  open,
  onOpenChange,
  controls,
  appearDelay = 0,
  glow = 78,
  className,
}: GlassFolderProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const filesRef = React.useRef<HTMLDivElement>(null);
  const hitRef = React.useRef<HTMLButtonElement>(null);
  const filesId = `${id}-archivos`;

  // ---- entrada: se ensambla la primera vez que entra en la vista -----------
  // Se escribe en el DOM (sin estado) para no volver a renderizar: sin JavaScript,
  // con movimiento reducido o ya visible al cargar, la carpeta nunca se oculta.
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || window.matchMedia(REDUCE).matches || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.gfAppear = "pending";
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        timer = window.setTimeout(() => (el.dataset.gfAppear = "done"), appearDelay);
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      delete el.dataset.gfAppear;
    };
  }, [appearDelay]);

  // ---- puntero: luz y paralaje siguen al cursor, sin renders ----------------
  // Solo con puntero fino; los eventos llegan únicamente mientras el cursor está encima.
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || !window.matchMedia(FINE).matches || window.matchMedia(REDUCE).matches) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const write = () => {
      raf = 0;
      el.style.setProperty("--gf-px", px.toFixed(3));
      el.style.setProperty("--gf-py", py.toFixed(3));
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const rect = el.getBoundingClientRect();
      px = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      py = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(write);
    };
    const leave = () => {
      px = 0;
      py = 0;
      if (!raf) raf = requestAnimationFrame(write);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  // ---- archivos cerrados: fuera del orden de tabulación y sin puntero -------
  React.useEffect(() => {
    filesRef.current?.toggleAttribute("inert", !open);
  }, [open]);

  // ---- Escape y una pulsación fuera cierran la carpeta abierta --------------
  // Los escuchadores solo existen mientras la carpeta está abierta (una a la vez).
  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onOpenChange(false);
      hitRef.current?.focus();
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      // Pulsar otra carpeta la abre y el estado controlado cierra esta: si se cerrara ya en
      // pointerdown, la bandeja plegada movería la otra carpeta antes del click.
      if (target instanceof Element && target.closest("[data-gf-root]")) return;
      if (controls && controls.split(" ").some((other) => document.getElementById(other)?.contains(target))) return;
      onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, onOpenChange, controls]);

  // La primera hoja de la lista queda delante, junto al cristal, y es también la primera en
  // el orden de foco: el orden del DOM sigue al de la lista y la profundidad lo invierte.
  const visible = files.slice(0, MAX_VISIBLE);

  return (
    <div
      ref={rootRef}
      className={`${styles.root}${className ? ` ${className}` : ""}`}
      data-gf-root=""
      data-open={open || undefined}
      style={{ "--gf-glow": `${glow}%`, "--gf-count": visible.length } as React.CSSProperties}
    >
      <div className={styles.stage}>
        <div className={styles.tilt}>
          <div className={styles.shadow} aria-hidden="true" />

          {/* panel posterior */}
          <div className={styles.back} style={{ clipPath: `path('${BACK_PATH}')` }} aria-hidden="true">
            <div className={styles.backSheen} />
          </div>
          <svg className={`${styles.rim} ${styles.backRim}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <path d={BACK_PATH} />
          </svg>

          {/* cubierta de cristal, con bisagra en el borde inferior */}
          <div className={styles.front} style={{ clipPath: `path('${FRONT_PATH}')` }}>
            <div className={styles.tint} aria-hidden="true" />
            <div className={styles.spec} aria-hidden="true" />
            <svg className={`${styles.rim} ${styles.frontRim}`} viewBox={`0 0 ${W} ${FRONT_H}`} aria-hidden="true">
              <defs>
                <linearGradient id={`${id}-borde`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#c9ecff" stopOpacity="0.95" />
                  <stop offset="0.35" stopColor="#77cfff" stopOpacity="0.4" />
                  <stop offset="1" stopColor="#357df4" stopOpacity="0.18" />
                </linearGradient>
              </defs>
              <path d={FRONT_PATH} stroke={`url(#${id}-borde)`} />
            </svg>
            <button
              ref={hitRef}
              type="button"
              className={styles.hit}
              aria-expanded={open}
              aria-controls={controls ? `${filesId} ${controls}` : filesId}
              aria-label={`${open ? "Cerrar" : "Abrir"} la carpeta ${label}, ${meta}`}
              onClick={() => onOpenChange(!open)}
            />
            <div className={styles.label} aria-hidden="true">
              <span className={styles.title}>{label}</span>
              <span className={styles.meta}>{meta}</span>
            </div>
          </div>

          {/* el contenido: después del cristal en el orden de foco, debajo en pantalla */}
          <div ref={filesRef} id={filesId} className={styles.files} role="list" aria-label={`Proyectos de ${label}`}>
            {visible.map((file, v) => {
              const depth = v;
              const slot = fanSlot(visible.length - 1 - v, visible.length);
              const jitter = rng(hashString(file.id));
              return (
                <div key={file.id} role="listitem" className={styles.slot}>
                  <Link
                    href={file.href}
                    className={styles.sheet}
                    data-layout={file.layout}
                    data-v6-project={file.id}
                    style={
                      {
                        "--gf-slot": slot,
                        "--gf-depth": depth,
                        "--gf-jx": `${((jitter() - 0.5) * 10).toFixed(2)}px`,
                        "--gf-jr": `${((jitter() - 0.5) * 3.2).toFixed(2)}deg`,
                        zIndex: visible.length - v,
                      } as React.CSSProperties
                    }
                  >
                    {file.layout === "landscape" && file.image ? (
                      <Image
                        className={styles.sheetArt}
                        src={file.image.src}
                        alt=""
                        width={file.image.width}
                        height={file.image.height}
                        sizes="(max-width: 1023px) 360px, 400px"
                        draggable={false}
                      />
                    ) : file.layout === "portrait" && file.image ? (
                      <span className={styles.phone} aria-hidden="true">
                        <Image
                          src={file.image.src}
                          alt=""
                          width={file.image.width}
                          height={file.image.height}
                          sizes="140px"
                          draggable={false}
                        />
                      </span>
                    ) : (
                      <span className={styles.visual} aria-hidden="true">
                        {file.visual}
                      </span>
                    )}
                    <span className={styles.sheetHead}>
                      <span className={styles.sheetName}>{file.name}</span>
                      <span className={styles.sheetTag} aria-hidden="true">
                        {file.tag}
                      </span>
                    </span>
                    <span className={styles.srOnly}>
                      {" "}
                      · {file.description}. Ver la ficha en el portafolio
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>

          {/* control visual de apertura: la cubierta entera es el botón */}
          <span className={styles.key} aria-hidden="true">
            <svg className={styles.glyph} viewBox="0 0 24 24">
              <path d="M6.5 14.5 12 9l5.5 5.5" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
