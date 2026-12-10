import { Courier_Prime, Newsreader } from "next/font/google";
import { loadPublishedReviews } from "@/lib/review-store";
import { reviewSubmissionEnabled } from "@/lib/review-config";
import { productBootScript } from "./k0";
import { V6Motion } from "./v6-motion";
import {
  V6Close,
  V6Hero,
  V6Lab,
  V6Material,
  V6Nav,
  V6Process,
  V6Questions,
  V6Reviews,
  V6Services,
  type V6Variant,
} from "./v6-sections";
import styles from "./v6.module.css";

// Two static cuts keep the editorial fonts inside the 120 KB budget: roman 500 for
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

/**
 * NEXO V6 "Beyond the Click", composed once and rendered by both the public Home
 * (variant "home") and the unindexed /v6 reference (variant "prototype"), so the
 * two can never diverge. Server-rendered on each request: published reviews are
 * read fresh, and the product image ships in the HTML (R2).
 */
export async function V6Page({ variant }: { variant: V6Variant }) {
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
      <V6Nav variant={variant} />
      <V6Hero />
      {/* R2: places the server-rendered product at K0 before first paint (see k0.ts). */}
      <script dangerouslySetInnerHTML={{ __html: productBootScript() }} />
      <V6Services />
      <V6Lab />
      <V6Material />
      <V6Process />
      <V6Reviews reviews={reviews} submissionEnabled={reviewSubmissionEnabled()} />
      <V6Questions />
      <V6Close variant={variant} />
      <V6Motion />
    </div>
  );
}
