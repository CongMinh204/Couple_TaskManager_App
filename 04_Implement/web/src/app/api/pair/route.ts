import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { PairingService } from "@/server/services/pairing-service";

/** GET /api/pair (SDD 4.1.12). PairingDto: the partner, or the active invite code. */
export async function GET() {
  return handle(async () => {
    const { db, user } = await requestContext();
    return new PairingService(db).getPairing(user.id);
  });
}

/** DELETE /api/pair (UC-41). Ends the pair. */
export async function DELETE() {
  return handle(async () => {
    const { db } = await requestContext();
    return new PairingService(db).unpair();
  });
}
