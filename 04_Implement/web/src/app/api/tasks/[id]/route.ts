import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";
import { deleteScopeSchema, updateTaskSchema } from "@/shared/task-schema";

/** GET /api/tasks/{id} (UC-09). */
export async function GET(_: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const { db } = await requestContext();
    return new TaskService(db).getTask(id);
  });
}

/** PATCH /api/tasks/{id} (UC-06). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const body = updateTaskSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new TaskService(db).updateTask(id, body.fields, body.scope, body.subtasks);
  });
}

/** DELETE /api/tasks/{id}?scope=this|series (UC-08). */
export async function DELETE(request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const scope = deleteScopeSchema.parse(new URL(request.url).searchParams.get("scope") ?? undefined);
    const { db } = await requestContext();
    await new TaskService(db).deleteTask(id, scope);
    return null;
  });
}
