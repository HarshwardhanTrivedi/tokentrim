import { z } from "zod";
import { WorkloadSchema } from "../workload/schema";

/** What the browser may send to the report and lead endpoints. */

export const SPEND_BANDS = {
  "under-500": "Under $500",
  "500-2k": "$500 to $2,000",
  "2k-10k": "$2,000 to $10,000",
  "10k-50k": "$10,000 to $50,000",
  "over-50k": "Over $50,000",
} as const;
type SpendBand = keyof typeof SPEND_BANDS;

/** Longest values the lead form accepts; the form uses the same numbers as maxLength. */
export const LEAD_LIMITS = { email: 254, text: 100 } as const;

export const ReportIdSchema = z.string().regex(/^[A-Za-z0-9_-]{12}$/);

export const SaveReportSchema = z.object({ lines: WorkloadSchema });

const optionalText = z
  .string()
  .trim()
  .max(LEAD_LIMITS.text, `Keep it under ${LEAD_LIMITS.text} characters`)
  .nullish()
  .transform((v) => v || null);

export const LeadSchema = z.object({
  reportId: ReportIdSchema,
  /** "price-alert" is the signup offered when there is little to save today. */
  kind: z.enum(["report", "price-alert"]),
  email: z.string().trim().toLowerCase().max(LEAD_LIMITS.email).pipe(z.email("Enter a valid email address")),
  company: optionalText,
  role: optionalText,
  spendBand: z
    .enum(Object.keys(SPEND_BANDS) as [SpendBand, ...SpendBand[]])
    .nullish()
    .transform((v) => v ?? null),
});
export type Lead = z.infer<typeof LeadSchema>;

/** Largest request bodies we will read: ten full lines, and one lead form. */
export const MAX_REPORT_BYTES = 8_000;
export const MAX_LEAD_BYTES = 2_000;
