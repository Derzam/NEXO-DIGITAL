"use client";

import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import Image from "next/image";
import type { PortfolioProject } from "./projects";
import styles from "./project-carousel.module.css";

/**
 * Adaptación de FeaturedBook: cada referencia se construye como un objeto en
 * capas (cubierta, lomo, canto, página interior y respaldo). Gira hacia el
 * puntero, su cubierta se levanta al pasar y, al activarla, se abre como una
 * puerta para mostrar la ficha interior. La información completa del proyecto
 * vive como texto junto al objeto, por lo que el 3D nunca la oculta.
 *
 * NEXO-V5B-P2: un mismo objeto admite cuatro presentaciones (data-presentation):
 * ventana de sistema (ORVENTI), smartphone (capturas verticales), ventana de
 * navegador (sitios web) y concepto. La proporción del objeto se calcula a partir
 * de la captura para no recortarla ni deformarla.
 */

/** Alto de la barra de ventana respecto del ancho del objeto (4,4cqw / 72%). */
const BAR = 4.4 / 72;
const SIZES: Record<PortfolioProject["presentation"], string> = {
  "desktop-system": "(max-width: 767px) 86vw, (max-width: 1099px) 70vw, 600px",
  website: "(max-width: 767px) 86vw, (max-width: 1099px) 70vw, 600px",
  "mobile-app": "(max-width: 767px) 52vw, (max-width: 1099px) 36vw, 300px",
  concept: "600px",
};

function objectRatio(project: PortfolioProject) {
  const image = project.image;
  if (!image) return undefined;
  if (project.presentation === "website") return 1 / (image.height / image.width + BAR);
  if (project.presentation === "mobile-app") return image.width / image.height;
  return undefined;
}

const hostOf = (url?: string) => (url ? new URL(url).host.replace(/^www\./, "") : undefined);
export function ProjectCard3D({ project, active, visual }: { project: PortfolioProject; active: boolean; visual?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const setTilt = (x: number, y: number) => {
    stageRef.current?.style.setProperty("--pf-tilt-x", x.toFixed(3));
    stageRef.current?.style.setProperty("--pf-tilt-y", y.toFixed(3));
  };

  const handleMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTilt(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
  };

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-open={open ? "true" : "false"}
      data-active={active ? "true" : "false"}
      data-tone={project.tone}
      data-presentation={project.presentation}
      style={{ "--pf-object-ratio": objectRatio(project) } as CSSProperties}
    >
      <div className={styles.shadow} aria-hidden="true" />
      <div className={styles.object}>
        <span className={styles.back} aria-hidden="true" />
        <span className={styles.edge} aria-hidden="true" />
        <span className={styles.spine} aria-hidden="true">
          <span>{project.name}</span>
        </span>
        <span className={styles.page} aria-hidden="true">
          <span className={styles.pageEyebrow}>
            {project.index} · {project.category}
          </span>
          <span className={styles.pageTitle}>{project.name}</span>
          <span className={styles.pageList}>
            {project.features.slice(0, 4).map((feature) => (
              <span key={feature}>{feature}</span>
            ))}
          </span>
          <span className={styles.pageFolio}>{project.nature}</span>
        </span>
        <span className={styles.hinge}>
          <span className={styles.cover}>
            <span className={styles.coverFront}>
              {project.presentation === "mobile-app" ? (
                <span className={styles.camera} aria-hidden="true" />
              ) : (
                <span className={styles.coverBar} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  {project.presentation === "website" ? (
                    <b className={styles.address}>{hostOf(project.publicUrl) ?? project.name}</b>
                  ) : (
                    <b>{project.name}</b>
                  )}
                </span>
              )}
              <span className={styles.coverScreen}>
                {project.image ? (
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    width={project.image.width}
                    height={project.image.height}
                    sizes={SIZES[project.presentation]}
                  />
                ) : (
                  <span className={styles.coverVisual}>{visual}</span>
                )}
              </span>
            </span>
            <span className={styles.coverInside} aria-hidden="true">
              <span className={styles.coverIndex}>{project.index}</span>
              <span className={styles.coverName}>{project.name}</span>
              <span className={styles.coverMark}>{project.category}</span>
            </span>
          </span>
        </span>
      </div>
      <button
        type="button"
        className={styles.hit}
        aria-pressed={open}
        aria-label={`${open ? "Cerrar" : "Abrir"} la vista 3D de ${project.name}`}
        data-pf-cursor={open ? "Cerrar" : "Abrir"}
        onClick={() => setOpen((value) => !value)}
        onPointerMove={handleMove}
        onPointerLeave={() => setTilt(0, 0)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.stopPropagation();
            setOpen(false);
          }
        }}
      />
    </div>
  );
}
