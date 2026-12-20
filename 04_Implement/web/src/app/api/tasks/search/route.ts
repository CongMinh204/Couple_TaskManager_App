import { z } from "zod";
import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";

const querySchema = z.object({
  keyword: z.string().max(200).default(""),
  ownerId: z.uuid().optional(),
  status: z.enum(["todo", "done"]).optional(),
  labelId: z.uuid().optional(),
});

/** GET /api/tasks/search?keyword&ownerId&status&labelId (UC-11). Returns TaskDto[]. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new TaskService(db).searchTasks(user.id, query);
  });
}
