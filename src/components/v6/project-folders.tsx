"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import GlassFolder, { type FolderFile } from "@/components/shadcn/glass-folder-cards";
import styles from "./project-folders.module.css";

/**
 * NEXO-V6-P4-A · Interactive Project Folders.
 *
 * Cuatro carpetas de cristal (una sola implementación, `GlassFolder`) con las nueve
 * referencias del portafolio. Solo una carpeta abierta a la vez; se cierra con el mismo
 * control, con Escape o pulsando fuera. Por debajo de 1024 px cada carpeta abierta
 * despliega además una bandeja táctil con las capturas completas, porque el abanico
 * original deja ver entera solo la hoja delantera y en táctil no hay hover para
 * levantar las demás.
 */

export type FolderProject = FolderFile & {
  category: string;
};

export type ProjectFolder = {
  id: string;
  index: string;
  label: string;
  meta: string;
  projects: FolderProject[];
};


// Desplazamiento del reflejo azul del panel posterior, para que las cuatro no sean idénticas.
const GLOWS = [78, 30, 62, 46];

export function ProjectFolders({ folders, conceptVisual }: { folders: ProjectFolder[]; conceptVisual: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const trays = useRef(new Map<string, HTMLDivElement>());

  const change = useCallback((id: string, next: boolean) => {
    setOpenId((current) => (next ? id : current === id ? null : current));
  }, []);

  // Las bandejas cerradas no reciben foco ni lectura en ningún momento, tampoco durante la
  // transición de cierre (en el HTML del servidor no llevan inert: sin JavaScript se ven).
  useEffect(() => {
    trays.current.forEach((tray, id) => tray.toggleAttribute("inert", id !== openId));
  }, [openId]);

  return (
    <>
      <noscript>
        {/* Sin JavaScript las carpetas se muestran abiertas: cada proyecto queda visible y enlazado. */}
        <style>{`[data-gf-root]{--gf-hinge:-24deg;--gf-lift:calc(var(--gf-open-lift,-96px) - (4 - var(--gf-count,4)) * var(--gf-open-stack,34px) * .75);--gf-spread:40px;--gf-fan:5deg;--gf-stack:var(--gf-open-stack,34px)}[data-pf-tray]{grid-template-rows:1fr!important;visibility:visible!important;opacity:1!important}`}</style>
      </noscript>
      <ul className={styles.grid} aria-label="Carpetas de proyectos destacados">
        {folders.map((folder, index) => {
          const open = openId === folder.id;
          const trayId = `${folder.id}-bandeja`;
          const files = folder.projects.map((project) =>
            project.layout === "visual" ? { ...project, visual: conceptVisual } : project,
          );
          return (
            <li key={folder.id} className={styles.cell} data-open={open || undefined} data-pf-folder={folder.id}>
              <GlassFolder
                id={folder.id}
                label={folder.label}
                meta={folder.meta}
                files={files}
                open={open}
                onOpenChange={(next) => change(folder.id, next)}
                controls={trayId}
                appearDelay={index * 140}
                glow={GLOWS[index % GLOWS.length]}
              />
              <div
                id={trayId}
                ref={(node) => {
                  if (node) trays.current.set(folder.id, node);
                  else trays.current.delete(folder.id);
                }}
                className={styles.tray}
                data-pf-tray=""
                data-open={open || undefined}
              >
                <div className={styles.trayInner}>
                  <ul className={styles.cards} aria-label={`${folder.label}: vista ampliada`}>
                    {folder.projects.map((project) => (
                      <li key={project.id} className={styles.cardItem} data-layout={project.layout}>
                        <Link href={project.href} className={styles.card} data-pf-card={project.id}>
                          <span className={styles.shot} aria-hidden="true">
                            {project.image && project.layout === "portrait" ? (
                              <span className={styles.phone}>
                                <Image
                                  src={project.image.src}
                                  alt=""
                                  width={project.image.width}
                                  height={project.image.height}
                                  sizes="140px"
                                />
                              </span>
                            ) : project.image ? (
                              <span className={styles.browser}>
                                <span className={styles.bar}>
                                  <i />
                                  <i />
                                  <i />
                                </span>
                                <Image
                                  src={project.image.src}
                                  alt=""
                                  width={project.image.width}
                                  height={project.image.height}
                                  sizes="300px"
                                />
                              </span>
                            ) : (
                              <span className={styles.concept}>
                                <span className={styles.conceptScale}>{conceptVisual}</span>
                              </span>
                            )}
                          </span>
                          <span className={styles.cardTag}>{project.tag}</span>
                          <span className={styles.cardName}>{project.name}</span>
                          <span className={styles.cardCategory}>{project.category}</span>
                          <span className={styles.srOnly}> · {project.description}.</span>
                          <span className={styles.cardMore}>Ver la ficha →</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
