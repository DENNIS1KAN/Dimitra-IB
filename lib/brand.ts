// The product name lives here and nowhere else (SPEC §15.7 #20). Rendered
// by <Wordmark> (components/rts/core.tsx); imported directly only where the
// brand appears as plain text: metadata, footers, the PDF stamp line.
export const BRAND_NAME = "Road to Success";
export const BRAND_MONOGRAM = "RTS";

// Formal name order (SPEC §15.7 #21): surname first. Conversational labels
// ("Note from Dimitra", "Send to Dimitra") keep the first name and do NOT
// use this constant.
export const TUTOR_NAME = "Anglou Dimitra";
export const BRAND_BYLINE = `by ${TUTOR_NAME}`;

/** What is taught, as plain text. */
export const BRAND_SCOPE = "IGCSE Chemistry and Biology";

/**
 * The address parents write to. Null until Dimitra gives one (LAUNCH.md): the
 * landing page then shows no contact button instead of a placeholder.
 */
export const CONTACT_EMAIL: string | null = null;

/** The footer line: "Road to Success, IGCSE Chemistry and Biology with Anglou Dimitra". */
export function brandFooterLine(scope = BRAND_SCOPE): string {
  return `${BRAND_NAME}, ${scope} with ${TUTOR_NAME}`;
}
