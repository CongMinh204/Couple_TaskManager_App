import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { StatisticsService } from "@/server/services/statistics-service";
import { labelQuerySchema } from "@/shared/statistics-schema";

/** GET /api/statistics/completed?from&to&labels&ownerId: the tasks behind a label of the chart. Returns LabelTaskDto[]. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = labelQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new StatisticsService(db).getCompleted(user.id, query);
  });
}
