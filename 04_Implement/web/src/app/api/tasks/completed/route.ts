import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TaskService } from "@/server/services/task-service";

/** GET /api/tasks/completed: how many tasks DELETE would remove. Returns { count }. */
export async function GET() {
  return handle(async () => {
    const { db, user } = await requestContext();
    return { count: await new TaskService(db).countCompleted(user.id) };
  });
}

/** DELETE /api/tasks/completed (UC-36). Returns { count }. */
export async function DELETE() {
  return handle(async () => {
    const { db } = await requestContext();
    return { count: await new TaskService(db).deleteCompleted() };
  });
}
