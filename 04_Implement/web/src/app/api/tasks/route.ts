import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";
import { createTaskSchema } from "@/shared/task-schema";
import { z } from "zod";

const querySchema = z.object({ ownerId: z.uuid().optional(), labelId: z.uuid().optional() });

/** GET /api/tasks?ownerId&labelId (UC-04). Returns TaskGroupsDto. */
export async function GET(request: Request) {
  return handle(async () => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = querySchema.parse(params);
    const { db, user } = await requestContext();
    return new TaskService(db).getTasks(user.id, query);
  });
}

/** POST /api/tasks (UC-05). Returns the created TaskDto. */
export async function POST(request: Request) {
  return handle(async () => {
    const body = createTaskSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new TaskService(db).createTask(body);
  }, 201);
}
