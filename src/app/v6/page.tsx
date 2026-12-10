import type { Metadata, Viewport } from "next";
import { V6Page } from "@/components/v6/v6-page";
import { pageMetadata } from "@/lib/seo";

// Same rendering mode as the Home: published reviews are read on each request.
export const dynamic = "force-dynamic";

const base = pageMetadata(
  "/v6",
  "Prototipo V6: Todo comienza con un clic",
  "Prototipo editorial de Nexo Digital Studio. Ruta aislada de evaluación, no indexada.",
);

// Reference route for P1/R1/R2: never indexed nor followed, and absent from the sitemap.
export const metadata: Metadata = {
  ...base,
  alternates: undefined,
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = { themeColor: "#EFE9DD", colorScheme: "light" };

export default function V6PrototypePage() {
  return <V6Page variant="prototype" />;
}
