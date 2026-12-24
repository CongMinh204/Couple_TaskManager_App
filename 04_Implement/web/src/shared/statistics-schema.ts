import { z } from "zod";
import { fitsRange, NO_LABEL } from "@/lib/statistics";

const ownerId = z.uuid().optional();
const range = { from: z.iso.date(), to: z.iso.date() };

/**
 * GET /api/statistics and /api/statistics/compare (SDD 4.3.30): a period up to today, or days that were picked.
 * `ownerId`: whose numbers, or whom to compare with.
 */
export const statisticsQuerySchema = z.union([
  z.object({ ownerId, period: z.enum(["7d", "month", "year"]) }),
  z.object({ ownerId, ...range }).refine(fitsRange, { path: ["from"] }),
]);

/** GET /api/statistics/completed and /api/statistics/focus. `labels`: ids with commas between them, or `NO_LABEL`. */
export const labelQuerySchema = z
  .object({
    ownerId,
    ...range,
    labels: z.union([
      z.literal(NO_LABEL),
      z
        .string()
        .transform((ids) => ids.split(","))
        .pipe(z.array(z.uuid()).max(100)),
    ]),
  })
  .refine(fitsRange, { path: ["from"] });

export type StatisticsQuery = z.infer<typeof statisticsQuerySchema>;
export type LabelQuery = z.infer<typeof labelQuerySchema>;
