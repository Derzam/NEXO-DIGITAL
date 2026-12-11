import { loadPublishedReviews } from "@/lib/review-store";
import { reviewSubmissionEnabled } from "@/lib/review-config";
import { productBootScript } from "./k0";
import { V6Motion } from "./v6-motion";
import { InPageAnchors } from "./in-page-anchors";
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
  V6Standards,
  type V6Variant,
} from "./v6-sections";
import styles from "./v6.module.css";

/**
 * NEXO V6 "Beyond the Click", composed once and rendered by both the public Home
 * (variant "home") and the unindexed /v6 reference (variant "prototype"), so the
 * two can never diverge. Server-rendered on each request: published reviews are
 * read fresh, and the product image ships in the HTML (R2). P2-R1 (dirección A):
 * the site's own Manrope and DM Sans, already loaded by the root layout, replace
 * the stationery fonts, so the route no longer downloads fonts of its own.
 */
export async function V6Page({ variant }: { variant: V6Variant }) {
  const reviews = await loadPublishedReviews();
  return (
    <div className={styles.root} data-v6-root="">
      {/* P2-R1 · dirección A: the product is in the first viewport at every width (on phones
          it hangs from NEXO), so it is fetched alongside the scripts everywhere. */}
      <link
        rel="preload"
        as="image"
        href="/images/v6/nexo-v6-mouse-premium.webp"
        media="(prefers-reduced-motion: no-preference)"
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
      <V6Standards />
      <V6Reviews reviews={reviews} submissionEnabled={reviewSubmissionEnabled()} />
      <V6Questions />
      <V6Close variant={variant} />
      <V6Motion />
      <InPageAnchors />
    </div>
  );
}
