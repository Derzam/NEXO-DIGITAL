/**
 * Public review submissions are opt-in per environment. The API route keeps its
 * own server-side check; this flag only decides whether the form is offered.
 */
export function reviewSubmissionEnabled(): boolean {
  return process.env.REVIEWS_SUBMISSION_ENABLED === "true";
}
