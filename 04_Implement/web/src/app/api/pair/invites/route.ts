import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { PairingService } from "@/server/services/pairing-service";

/** POST /api/pair/invites (UC-39). Creates a new code; the old one stops working. */
export async function POST() {
  return handle(async () => {
    const { db } = await requestContext();
    return new PairingService(db).createInvite();
  }, 201);
}
