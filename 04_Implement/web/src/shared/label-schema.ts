import { z } from "zod";

/** Colour keys of the current palette (SC-14 mockup swatches). */
export const LABEL_COLORS = ["accent", "accent-2", "ink", "muted"] as const;
export type LabelColor = (typeof LABEL_COLORS)[number];

/** LabelRequest (SDD 4.3.12). Name required (MSG02), at most 30 characters (D3). */
export const labelSchema = z
  .object({
    name: z.string().trim().min(1, "MSG02").max(30, "MSG02"),
    color: z.enum(LABEL_COLORS),
  })
  .strict();

export type LabelRequest = z.infer<typeof labelSchema>;
