import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { ExportService } from "@/server/services/export-service";

/** GET /api/export (UC-37). Returns ExportDataDto: the caller's own data only. */
export async function GET() {
  return handle(async () => {
    const { db, user } = await requestContext();
    return new ExportService(db).collectUserData(user.id);
  });
}
