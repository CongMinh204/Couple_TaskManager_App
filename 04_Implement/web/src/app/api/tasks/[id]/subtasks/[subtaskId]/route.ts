import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";
import { toggleSubtaskSchema } from "@/shared/task-schema";

/** PATCH /api/tasks/{taskId}/subtasks/{subtaskId} (UC-10). Returns SubtaskDto. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/tasks/[id]/subtasks/[subtaskId]">) {
  return handle(async () => {
    const { id, subtaskId } = await ctx.params;
    const { isDone } = toggleSubtaskSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new TaskService(db).toggleSubtask(id, subtaskId, isDone);
  });
}
