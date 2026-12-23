import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { AvatarService } from "@/server/services/avatar-service";

/** PUT /api/avatars: the caller's new picture, cropped by the browser (WebP or JPEG). */
export async function PUT(request: Request) {
  return handle(async () => {
    const { db } = await requestContext();
    await new AvatarService(db).save(Buffer.from(await request.arrayBuffer()));
    return null;
  });
}
