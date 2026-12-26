import { z } from "zod";

/** Colour keys of the current palette, in the order of the swatches (board "Sửa nhãn"). */
/** BR-06: the colours of labels and habits, in the order of the pickers. The database accepts these only. */
export const LABEL_COLORS = ["accent-2", "accent", "muted", "ink", "orange", "pink", "purple", "blue", "green", "brown"] as const;
export type LabelColor = (typeof LABEL_COLORS)[number];

export const LABEL_NAME_MAX = 30;

/** LabelRequest (SDD 4.3.12). Name required (MSG02), at most 30 characters (D3). */
export const labelSchema = z
  .object({
    name: z.string().trim().min(1, "MSG02").max(LABEL_NAME_MAX, "MSG02"),
    color: z.enum(LABEL_COLORS),
  })
  .strict();

export type LabelRequest = z.infer<typeof labelSchema>;
