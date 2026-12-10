import type { Metadata, Viewport } from "next";
import { Courier_Prime, Newsreader } from "next/font/google";
import { productBootScript } from "@/components/v6/k0";
import { V6Motion } from "@/components/v6/v6-motion";
import {
  V6Close,
  V6Hero,
  V6Lab,
  V6Material,
  V6Nav,
  V6Process,
  V6Questions,
  V6Services,
} from "@/components/v6/v6-sections";
import styles from "@/components/v6/v6.module.css";
import { loadPublishedReviews } from "@/lib/review-store";
import { pageMetadata } from "@/lib/seo";

// Same rendering mode as the Home: published reviews are read on each request.
export const dynamic = "force-dynamic";

// Two static cuts keep the new fonts inside the 120 KB budget: roman 500 for
// headings and the wordmark, italic 400 for the single emphasised phrase.
const serif = Newsreader({
  subsets: ["latin"],
  style: "normal",
  weight: "500",
  variable: "--v6-serif",
  display: "swap",
});
const serifItalic = Newsreader({
  subsets: ["latin"],
  style: "italic",
  weight: "400",
  variable: "--v6-serif-italic",
  display: "swap",
});
const mono = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--v6-mono",
  display: "swap",
});

const base = pageMetadata(
  "/v6",
  "Prototipo V6: Todo comienza con un clic",
  "Prototipo editorial de Nexo Digital Studio. Ruta aislada de evaluación, no indexada.",
);

// Prototype route: never indexed nor followed, and absent from the sitemap.
export const metadata: Metadata = {
  ...base,
  alternates: undefined,
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = { themeColor: "#EFE9DD", colorScheme: "light" };

export default async function V6Page() {
  const reviews = await loadPublishedReviews();
  return (
    <div className={`${styles.root} ${serif.variable} ${serifItalic.variable} ${mono.variable}`} data-v6-root="">
      {/* Desktop shows the product in the first viewport: fetch it alongside the scripts. */}
      <link
        rel="preload"
        as="image"
        href="/images/v6/nexo-v6-mouse-premium.webp"
        media="(min-width: 1024px) and (prefers-reduced-motion: no-preference)"
        fetchPriority="high"
      />
      <noscript>
        {/* Without JavaScript there is no travelling product: hide it and release its mobile stage. */}
        <style>{`[data-v6-stage],[data-v6-product]{display:none!important}`}</style>
      </noscript>
      <V6Nav />
      <V6Hero />
      {/* R2: places the server-rendered product at K0 before first paint (see k0.ts). */}
      <script dangerouslySetInnerHTML={{ __html: productBootScript() }} />
      <V6Services />
      <V6Lab />
      <V6Material />
      <V6Process />
      <V6Questions reviews={reviews} />
      <V6Close />
      <V6Motion />
    </div>
  );
}
