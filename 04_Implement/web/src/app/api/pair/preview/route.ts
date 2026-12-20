import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { PairingService } from "@/server/services/pairing-service";
import { inviteCodeSchema } from "@/shared/invite-code";
import { InvalidCodeError } from "@/shared/errors/app-errors";

/** POST /api/pair/preview (UC-40). 400 MSG24, 409 MSG25, 429 MSG26. */
export async function POST(request: Request) {
  return handle(async () => {
    const parsed = inviteCodeSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) throw new InvalidCodeError();
    const { db } = await requestContext();
    return new PairingService(db).previewInvite(parsed.data.code);
  });
}
