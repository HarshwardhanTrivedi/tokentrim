/**
 * Bounds on the plain-English box. A plain module with no zod, so the browser can import it
 * without building the intake schemas it never uses.
 */
export const MIN_INTAKE_CHARS = 10;
/** Most characters we accept from the user. Keeps cost per call bounded and junk out. */
export const MAX_INTAKE_CHARS = 2000;
/** Largest request body: the text at up to 4 bytes a character, plus the JSON around it. */
export const MAX_INTAKE_BYTES = MAX_INTAKE_CHARS * 4 + 100;

export const INTAKE_TOO_SHORT = "Describe your usage in a sentence or two first.";
export const INTAKE_TOO_LONG = `Please keep it under ${MAX_INTAKE_CHARS} characters.`;
