import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { StatisticsService } from "@/server/services/statistics-service";
import { labelQuerySchema } from "@/shared/statistics-schema";

/** GET /api/statistics/focus?from&to&labels&ownerId: where the focus time of a label went. Returns LabelFocusDto[]. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = labelQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new StatisticsService(db).getFocus(user.id, query);
  });
}
