import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { LabelService } from "@/server/services/label-service";
import { labelSchema } from "@/shared/label-schema";

/** PATCH /api/labels/{id} (UC-13). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/labels/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const body = labelSchema.parse(await request.json().catch(() => null));
    const { db, user } = await requestContext();
    return new LabelService(db).updateLabel(user.id, id, body);
  });
}

/** DELETE /api/labels/{id} (UC-14). */
export async function DELETE(_: Request, ctx: RouteContext<"/api/labels/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const { db, user } = await requestContext();
    await new LabelService(db).deleteLabel(user.id, id);
    return null;
  });
}
