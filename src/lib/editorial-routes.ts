/**
 * Routes that render the NEXO V6 editorial shell (own nav and footer, warm paper
 * theme). Every other public route keeps the dark ProposalHeader/ProposalFooter.
 * Reverting the Home to the previous design means removing "/" from here and
 * rendering LegacyHome in src/app/page.tsx.
 */
export function isEditorialRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === "/digital-city-preview" || pathname === "/" || pathname === "/v6" || pathname.startsWith("/v6/");
}
