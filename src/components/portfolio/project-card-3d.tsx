"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import Image from "next/image";
import type { PortfolioProject } from "./projects";
import styles from "./project-carousel.module.css";

/**
 * Adaptación de FeaturedBook: cada referencia se construye como un objeto en
 * capas (cubierta, lomo, canto, página interior y respaldo). Gira hacia el
 * puntero, su cubierta se levanta al pasar y, al activarla, se abre como una
 * puerta para mostrar la ficha interior. La información completa del proyecto
 * vive como texto junto al objeto, por lo que el 3D nunca la oculta.
 */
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
              <span className={styles.coverBar} aria-hidden="true">
                <i />
                <i />
                <i />
                <b>{project.name}</b>
              </span>
              <span className={styles.coverScreen}>
                {project.image ? (
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    width={project.image.width}
                    height={project.image.height}
                    sizes="(max-width: 767px) 86vw, (max-width: 1099px) 70vw, 600px"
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
