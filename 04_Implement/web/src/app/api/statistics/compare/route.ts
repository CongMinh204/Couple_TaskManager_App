import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { StatisticsService } from "@/server/services/statistics-service";
import { statisticsQuerySchema } from "@/shared/statistics-schema";

/** GET /api/statistics/compare?period&ownerId, or from&to (UC-34); `ownerId` is the partner. Returns CompareDto. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = statisticsQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new StatisticsService(db).compare(user.id, query);
  });
}
