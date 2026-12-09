"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { ProjectCard3D } from "./project-card-3d";
import type { PortfolioProject } from "./projects";
import styles from "./project-carousel.module.css";

export type CarouselProject = PortfolioProject & { actionHref: string; external: boolean };

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Carrusel de referencias. Sin JavaScript es una fila desplazable con
 * scroll-snap (táctil y teclado nativos); con JavaScript añade controles,
 * indicadores y flechas del teclado. No avanza solo.
 */
export function ProjectCarousel({ projects, conceptVisual }: { projects: CarouselProject[]; conceptVisual: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(0, Math.min(projects.length - 1, index));
    const slide = track.children[next] as HTMLElement | undefined;
    if (!slide) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Durante un desplazamiento programado se ignoran las posiciones intermedias.
    targetRef.current = next;
    window.setTimeout(() => {
      if (targetRef.current === next) targetRef.current = null;
    }, 1200);
    track.scrollTo({ left: slide.offsetLeft, behavior: reduced ? "auto" : "smooth" });
    setActive(next);
  }, [projects.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const width = track.clientWidth || 1;
      const current = Math.max(0, Math.min(projects.length - 1, Math.round(track.scrollLeft / width)));
      if (targetRef.current !== null) {
        if (current !== targetRef.current) return;
        targetRef.current = null;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", onScroll);
    };
  }, [projects.length]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(active + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(active - 1);
    }
  };

  return (
    <div className={styles.carousel} onKeyDown={onKeyDown}>
      <div className={styles.controls}>
        <p className={styles.counter} aria-live="polite">
          <span className="tw:sr-only">Referencia </span>
          <strong>{pad(active + 1)}</strong>
          <span aria-hidden="true"> / </span>
          <span className="tw:sr-only"> de </span>
          {pad(projects.length)}
          <span className="tw:sr-only">: {projects[active]?.name}</span>
        </p>
        <div className={styles.dots}>
          {projects.map((project, index) => (
            <button
              key={project.id}
              type="button"
              className={styles.dot}
              aria-current={index === active ? "true" : undefined}
              onClick={() => goTo(index)}
            >
              <span>{project.index}</span>
              <span className="tw:sr-only"> {project.name}</span>
            </button>
          ))}
        </div>
        <div className={styles.arrows}>
          <button type="button" className={styles.arrow} aria-label="Referencia anterior" disabled={active === 0} onClick={() => goTo(active - 1)}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" className={styles.arrow} aria-label="Referencia siguiente" disabled={active === projects.length - 1} onClick={() => goTo(active + 1)}>
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className={styles.track}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Referencias del portafolio"
      >
        {projects.map((project, index) => (
          <article
            key={project.id}
            id={`proyecto-${project.id}`}
            className={styles.slide}
            aria-roledescription="diapositiva"
            aria-labelledby={`proyecto-${project.id}-title`}
            data-tone={project.tone}
          >
            <ProjectCard3D project={project} active={index === active} visual={project.image ? undefined : conceptVisual} />
            <div className={styles.details}>
              <p className={styles.category}>
                <span>{project.index}</span> {project.category}
              </p>
              <h3 id={`proyecto-${project.id}-title`}>{project.name}</h3>
              <p className={styles.subtitle}>{project.subtitle}</p>
              <p className={styles.description}>{project.description}</p>
              <ul className={styles.features} aria-label={`Funcionalidades de referencia de ${project.name}`}>
                {project.features.map((feature) => (
                  <li key={feature}>
                    <Check size={16} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <p className={styles.nature}>{project.nature}</p>
              <p className={styles.note}>{project.note}</p>
              <div className={styles.actions}>
                {project.external ? (
                  <a className={styles.primary} href={project.actionHref} target="_blank" rel="noopener noreferrer">
                    {project.action.label} <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                ) : (
                  <Link className={styles.primary} href={project.actionHref}>
                    {project.action.label} <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                )}
                {project.image ? (
                  <Link className={styles.secondary} href="/servicios#proyectos-referencia">
                    Ver referencias en servicios <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
