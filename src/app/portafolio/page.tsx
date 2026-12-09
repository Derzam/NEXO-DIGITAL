import { pendingPageMetadata } from "@/lib/seo";
import { InteriorCta, InteriorShell } from "@/components/interiors/shell";
import { PortfolioHero } from "@/components/portfolio/portfolio-hero";
import { PortfolioMotion } from "@/components/portfolio/portfolio-motion";
import { PortfolioMethodology, PortfolioProjects, PortfolioSolutions } from "@/components/portfolio/portfolio-sections";

export const metadata = pendingPageMetadata("/portafolio", "Portafolio de soluciones digitales", "Explora las áreas de trabajo de Nexo Digital Studio y conoce la preparación de sus próximos casos de estudio.");

export default function PortfolioPage() {
  return (
    <InteriorShell>
      <div data-pf-root>
        <PortfolioHero />
        <PortfolioProjects />
        <PortfolioSolutions />
        <PortfolioMethodology />
        <InteriorCta />
        <PortfolioMotion />
      </div>
    </InteriorShell>
  );
}
