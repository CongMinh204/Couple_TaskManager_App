import { z } from "zod";

/** GET /api/statistics and /api/statistics/compare (SDD 4.3.30). `ownerId`: whose numbers, or whom to compare with. */
export const statisticsQuerySchema = z.object({
  ownerId: z.uuid().optional(),
  period: z.enum(["7d", "month", "year"]),
});

export type StatisticsQuery = z.infer<typeof statisticsQuerySchema>;
