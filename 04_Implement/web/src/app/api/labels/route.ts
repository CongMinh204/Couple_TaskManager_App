import { z } from "zod";
import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";

/** GET /api/labels?ownerId (BR-06). Label management comes with M4. */
export async function GET(request: Request) {
  return handle(async () => {
    const ownerId = z.uuid().optional().parse(new URL(request.url).searchParams.get("ownerId") ?? undefined);
    const { db, user } = await requestContext();
    return new TaskService(db).getLabels(user.id, ownerId);
  });
}
