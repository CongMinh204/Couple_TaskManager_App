import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, expect, it, vi } from "vitest";
import type { PartnerNotice } from "@/server/push/partner-message";
import { sendPush } from "@/server/push/web-push";
import { PartnerNoticeService } from "./partner-notice-service";

vi.mock("server-only", () => ({}));
vi.mock("@/server/push/web-push", () => ({ sendPush: vi.fn() }));

const notice: PartnerNotice = { what: "asked", partner_id: "linh", session_type: "focus", duration_minutes: 50 };

/** The database: what it has of these two, and which devices it was told to forget. */
function database({ devices = ["phone"], nickname = null as string | null, language = "vi" } = {}) {
  const asked: string[] = [];
  const forgotten: string[] = [];
  const rows = {
    push_subscriptions: devices.map((name) => ({ endpoint: name, p256dh: "key", auth: "auth" })),
    settings: { language, partner_nickname: nickname },
    users: { display_name: "Minh Nguyễn" },
  };
  const from = (table: keyof typeof rows) => {
    const answer = { data: rows[table], error: null };
    const read = {
      eq: (_column: string, id: string) => {
        asked.push(`${table} of ${id}`);
        return { returns: async () => answer, single: async () => answer };
      },
    };
    return {
      select: () => read,
      delete: () => ({
        in: async (_column: string, gone: string[]) => {
          forgotten.push(...gone);
          return { error: null };
        },
      }),
    };
  };
  return { service: new PartnerNoticeService({ from } as unknown as SupabaseClient), asked, forgotten };
}
const sent = () => vi.mocked(sendPush).mock.calls.map(([to, message, keep]) => [to.endpoint, message.title, keep]);

beforeEach(() => {
  vi.mocked(sendPush).mockReset().mockResolvedValue("sent");
});

it("reaches every device of the partner, for as long as the invitation is open", async () => {
  const { service, asked, forgotten } = database({ devices: ["phone", "laptop"] });
  await service.send("minh", notice);
  expect(sent()).toEqual([["phone", "Minh Nguyễn rủ bạn học cùng", 600], ["laptop", "Minh Nguyễn rủ bạn học cùng", 600]]);
  expect(asked.sort()).toEqual(["push_subscriptions of linh", "settings of linh", "users of minh"]);
  expect(forgotten).toEqual([]);
});

it("uses the partner's language and their name for the user", async () => {
  await database({ nickname: "Gấu", language: "en" }).service.send("minh", notice);
  expect(sent()[0][1]).toBe("Gấu invites you to focus together");
});

it("forgets the devices that are gone, and only those", async () => {
  vi.mocked(sendPush).mockImplementation(async ({ endpoint }) => (endpoint === "old" ? "gone" : endpoint === "busy" ? "failed" : "sent"));
  const { service, forgotten } = database({ devices: ["old", "busy", "new"] });
  await service.send("minh", notice);
  expect(forgotten).toEqual(["old"]);
});
