import { z } from "zod";
import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { LabelService } from "@/server/services/label-service";
import { labelSchema } from "@/shared/label-schema";

/** GET /api/labels?ownerId: the label set of the owner, or of the partner (BR-06). */
export async function GET(request: Request) {
  return handle(async () => {
    const ownerId = z.uuid().optional().parse(new URL(request.url).searchParams.get("ownerId") ?? undefined);
    const { db, user } = await requestContext();
    return new LabelService(db).getLabels(ownerId ?? user.id);
  });
}

/** POST /api/labels (UC-12). */
export async function POST(request: Request) {
  return handle(async () => {
    const body = labelSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new LabelService(db).createLabel(body);
  }, 201);
}
