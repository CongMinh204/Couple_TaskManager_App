import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { PairingService } from "@/server/services/pairing-service";
import { inviteCodeSchema } from "@/shared/invite-code";
import { InvalidCodeError } from "@/shared/errors/app-errors";

/** POST /api/pair/join (UC-40). Pairs the two users and returns PairingDto. */
export async function POST(request: Request) {
  return handle(async () => {
    const parsed = inviteCodeSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) throw new InvalidCodeError();
    const { db, user } = await requestContext();
    return new PairingService(db).pair(user.id, parsed.data.code);
  });
}
