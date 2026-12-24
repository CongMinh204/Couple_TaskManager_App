import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { StatisticsService } from "@/server/services/statistics-service";
import { statisticsQuerySchema } from "@/shared/statistics-schema";

/** GET /api/statistics?period&ownerId, or from&to instead of period (UC-33). Returns StatisticsDto. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = statisticsQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new StatisticsService(db).getStatistics(user.id, query);
  });
}
