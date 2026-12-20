import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";

/** POST /api/tasks/{id}/complete (UC-07). Returns CompleteTaskResultDto. */
export async function POST(_: Request, ctx: RouteContext<"/api/tasks/[id]/complete">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const { db } = await requestContext();
    return new TaskService(db).completeTask(id);
  });
}

/** DELETE /api/tasks/{id}/complete (UC-07 1a): back to Todo. Returns TaskDto. */
export async function DELETE(_: Request, ctx: RouteContext<"/api/tasks/[id]/complete">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const { db } = await requestContext();
    return new TaskService(db).uncompleteTask(id);
  });
}
