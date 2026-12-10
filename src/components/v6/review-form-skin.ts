import type { ReviewFormSkin } from "@/components/proposal/review-form";
import styles from "./v6.module.css";

/**
 * Editorial presentation of the shared ReviewForm: paper, ink, hairlines and
 * square corners. Only class names change; validation, consent, Turnstile,
 * honeypot and the /api/reviews call stay in ReviewForm.
 */
export const editorialReviewFormSkin: ReviewFormSkin = {
  root: styles.form,
  title: styles.formTitle,
  intro: styles.formIntro,
  pending: styles.formPending,
  pendingLink: styles.formPendingLink,
  form: styles.formBody,
  fieldset: styles.formFieldset,
  pair: styles.formPair,
  ratingFieldset: styles.formRating,
  ratingGroup: styles.formRatingGroup,
  srOnly: styles.srOnly,
  ratingError: styles.formError,
  hint: styles.formHint,
  honeypot: styles.formHoneypot,
  submit: styles.button,
  success: styles.formSuccess,
  error: styles.formError,
  footnote: styles.formHint,
  field: styles.formField,
  label: styles.formLabel,
  input: styles.formInput,
  textarea: `${styles.formInput} ${styles.formTextarea}`,
  check: styles.formCheck,
  checkbox: styles.formCheckbox,
  ratingOption: styles.formStar,
  ratingOn: styles.formStarOn,
  ratingOff: styles.formStarOff,
  ratingValue: styles.formStarValue,
  turnstileTheme: "light",
};
