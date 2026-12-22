"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { ProjectCard3D } from "./project-card-3d";
import { projectFilters, type PortfolioProject, type ProjectFilter } from "./projects";
import styles from "./project-carousel.module.css";

export type ResolvedAction = { label: string; href: string; external: boolean };
export type CarouselProject = PortfolioProject & { primary: ResolvedAction; second?: ResolvedAction };

type FilterId = ProjectFilter | "todos";

const pad = (value: number) => String(value).padStart(2, "0");
const SLIDE_PREFIX = "proyecto-";
const noop = () => () => {};
const matches = (project: PortfolioProject, filter: FilterId) => filter === "todos" || project.filter === filter;

function ActionLink({ action, className }: { action: ResolvedAction; className: string }) {
  const Icon = action.external ? ArrowUpRight : ArrowRight;
  return action.external ? (
    <a className={className} href={action.href} target="_blank" rel="noopener noreferrer">
      {action.label} <Icon size={18} aria-hidden="true" />
      <span className="tw:sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  ) : (
    <Link className={className} href={action.href}>
      {action.label} <Icon size={18} aria-hidden="true" />
    </Link>
  );
}

/**
 * Carrusel de referencias. Sin JavaScript es una fila desplazable con
 * scroll-snap (táctil y teclado nativos) que muestra todas las referencias; con
 * JavaScript añade filtros por categoría, controles, indicadores y flechas del
 * teclado. No avanza solo. Las referencias filtradas siguen en el HTML para que
 * los anclajes directos (#proyecto-…) funcionen: si apuntan a una referencia
 * oculta, el filtro vuelve a «Todos».
 */
export function ProjectCarousel({ projects, conceptVisual }: { projects: CarouselProject[]; conceptVisual: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<number | null>(null);
  const pendingHashRef = useRef<string | null>(null);
  const appliedFilterRef = useRef<FilterId>("todos");
  const [active, setActive] = useState(0);
  const [filter, setFilter] = useState<FilterId>("todos");
  // Los filtros solo existen con JavaScript: en el HTML del servidor quedan ocultos.
  const ready = useSyncExternalStore(noop, () => true, () => false);

  const visible = useMemo(() => projects.filter((project) => matches(project, filter)), [projects, filter]);
  const counts = useMemo(() => {
    const result: Record<string, number> = { todos: projects.length };
    for (const project of projects) result[project.filter] = (result[project.filter] ?? 0) + 1;
    return result;
  }, [projects]);

  const slideOf = useCallback((id: string) => document.getElementById(`${SLIDE_PREFIX}${id}`), []);

  const goTo = useCallback(
    (index: number, behavior?: ScrollBehavior) => {
      const track = trackRef.current;
      if (!track) return;
      const next = Math.max(0, Math.min(visible.length - 1, index));
      const slide = visible[next] ? slideOf(visible[next].id) : null;
      if (!slide) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Durante un desplazamiento programado se ignoran las posiciones intermedias.
      targetRef.current = next;
      window.setTimeout(() => {
        if (targetRef.current === next) targetRef.current = null;
      }, 1200);
      track.scrollTo({ left: slide.offsetLeft, behavior: behavior ?? (reduced ? "auto" : "smooth") });
      setActive(next);
    },
    [visible, slideOf],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const width = track.clientWidth || 1;
      const current = Math.max(0, Math.min(visible.length - 1, Math.round(track.scrollLeft / width)));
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
  }, [visible.length]);

  // Anclajes directos: si la referencia está filtrada, se restablece «Todos» y se muestra.
  useEffect(() => {
    const onHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash.startsWith(SLIDE_PREFIX)) return;
      const id = hash.slice(SLIDE_PREFIX.length);
      if (!projects.some((project) => project.id === id)) return;
      if (visible.some((project) => project.id === id)) {
        const position = visible.findIndex((project) => project.id === id);
        goTo(position, "auto");
        return;
      }
      pendingHashRef.current = id;
      setFilter("todos");
      setActive(projects.findIndex((project) => project.id === id));
    };
    // Un enlace al anclaje ya activo no dispara hashchange (p. ej. el índice del hero tras filtrar).
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#proyecto-']");
      if (link && link.getAttribute("href") === window.location.hash) window.setTimeout(onHash, 0);
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, [projects, visible, goTo]);

  // Carga directa con anclaje (#proyecto-…): algunos motores (WebKit) no llegan a la
  // diapositiva si el desplazamiento nativo ocurre antes de asentar el diseño. Se
  // repite una vez, tras cargar las fuentes, sin tocar la posición si no hay anclaje.
  const initialHashRef = useRef(false);
  useEffect(() => {
    if (initialHashRef.current) return;
    initialHashRef.current = true;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash.startsWith(SLIDE_PREFIX)) return;
    const id = hash.slice(SLIDE_PREFIX.length);
    const position = projects.findIndex((project) => project.id === id);
    if (position === -1) return;
    document.fonts.ready.then(() => {
      const slide = slideOf(id);
      const track = trackRef.current;
      if (!slide || !track) return;
      track.scrollTo({ left: slide.offsetLeft, behavior: "auto" });
      slide.scrollIntoView({ block: "start" });
      // Si el navegador ya desplazó la pista antes de hidratar, no habrá evento «scroll»
      // que actualice la referencia activa (contador, indicadores e iluminación).
      setActive(position);
    });
  }, [projects, slideOf]);

  // Tras un cambio de filtro, la pista vuelve al inicio o a la referencia del anclaje pendiente.
  useEffect(() => {
    if (appliedFilterRef.current === filter) return;
    appliedFilterRef.current = filter;
    const track = trackRef.current;
    const pending = pendingHashRef.current;
    pendingHashRef.current = null;
    const slide = pending ? slideOf(pending) : null;
    targetRef.current = null;
    track?.scrollTo({ left: slide ? slide.offsetLeft : 0, behavior: "auto" });
    slide?.scrollIntoView({ block: "start" });
  }, [filter, slideOf]);

  const applyFilter = (next: FilterId) => {
    if (next === filter) return;
    setFilter(next);
    setActive(0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.target as HTMLElement).closest("[data-pf-filters]")) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(active + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(active - 1);
    }
  };

  const filterLabel = projectFilters.find((item) => item.id === filter)?.label ?? "Todos";

  return (
    <div className={styles.carousel} onKeyDown={onKeyDown}>
      <div className={styles.filters} role="group" aria-label="Filtrar referencias por categoría" data-pf-filters hidden={!ready}>
        {projectFilters.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.filter}
            aria-pressed={filter === item.id}
            onClick={() => applyFilter(item.id)}
          >
            {item.label}
            <span className={styles.filterCount} aria-hidden="true">
              {counts[item.id] ?? 0}
            </span>
            <span className="tw:sr-only">, {counts[item.id] ?? 0} referencias</span>
          </button>
        ))}
      </div>

      <div className={styles.controls}>
        <p className={styles.counter} aria-live="polite">
          <span className="tw:sr-only">Referencia </span>
          <strong>{pad(active + 1)}</strong>
          <span aria-hidden="true"> / </span>
          <span className="tw:sr-only"> de </span>
          {pad(visible.length)}
          <span className="tw:sr-only">: {visible[active]?.name}</span>
          {filter !== "todos" ? <span className={styles.counterFilter}> · {filterLabel}</span> : null}
        </p>
        <div className={styles.dots}>
          {visible.map((project, index) => (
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
          <button type="button" className={styles.arrow} aria-label="Referencia siguiente" disabled={active >= visible.length - 1} onClick={() => goTo(active + 1)}>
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
        {projects.map((project) => {
          const position = visible.indexOf(project);
          return (
            <article
              key={project.id}
              id={`${SLIDE_PREFIX}${project.id}`}
              className={styles.slide}
              aria-roledescription="diapositiva"
              aria-labelledby={`${SLIDE_PREFIX}${project.id}-title`}
              data-tone={project.tone}
              data-presentation={project.presentation}
              data-filter={project.filter}
              hidden={position === -1}
            >
              <ProjectCard3D project={project} active={position === active} visual={project.image ? undefined : conceptVisual} />
              <div className={styles.details}>
                <p className={styles.category}>
                  <span>{project.index}</span> {project.category}
                </p>
                <h3 id={`${SLIDE_PREFIX}${project.id}-title`}>{project.name}</h3>
                <p className={styles.subtitle}>{project.subtitle}</p>
                {project.sector || project.client ? (
                  <dl className={styles.meta}>
                    {project.client ? (
                      <div>
                        <dt>Cliente</dt>
                        <dd>{project.client}</dd>
                      </div>
                    ) : null}
                    {project.sector ? (
                      <div>
                        <dt>Sector</dt>
                        <dd>{project.sector}</dd>
                      </div>
                    ) : null}
                  </dl>
                ) : null}
                <p className={styles.description}>{project.description}</p>
                <ul className={styles.features} aria-label={`Funcionalidades de ${project.name}`}>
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
                  <ActionLink action={project.primary} className={styles.primary} />
                  {project.second ? <ActionLink action={project.second} className={styles.secondary} /> : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
