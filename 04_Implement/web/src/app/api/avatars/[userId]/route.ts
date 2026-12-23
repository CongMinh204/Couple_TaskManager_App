import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { AvatarService } from "@/server/services/avatar-service";

/** GET /api/avatars/{userId}?v: the picture of the caller or the partner. `v` changes with the picture. */
export async function GET(_request: Request, ctx: RouteContext<"/api/avatars/[userId]">) {
  try {
    const userId = z.uuid().parse((await ctx.params).userId);
    const { db } = await requestContext();
    const { type, bytes } = await new AvatarService(db).read(userId);
    return new Response(bytes, {
      headers: {
        "content-type": type,
        "cache-control": "private, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return handle(() => Promise.reject(error));
  }
}
