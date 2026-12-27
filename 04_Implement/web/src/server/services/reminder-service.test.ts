import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, expect, it, vi } from "vitest";
import type { DueReminder } from "@/server/push/reminder-message";
import { sendPush } from "@/server/push/web-push";
import { ReminderService } from "./reminder-service";

vi.mock("server-only", () => ({}));
vi.mock("@/server/push/web-push", () => ({ sendPush: vi.fn() }));
vi.mock("@/server/http/report-problem", () => ({ reportProblem: vi.fn(async () => undefined) }));

const device = (name: string) => ({ endpoint: `https://push.test/${name}`, p256dh: "key", auth: "auth" });
const task = (id: string, more: Partial<DueReminder> = {}): DueReminder => ({
  id,
  language: "vi",
  remind_at: "2026-12-27T07:00:00+00:00",
  day: "2026-12-27",
  starts_at: "14:00",
  task: { title: id, is_private: false, lead_minutes: 0 },
  habit: null,
  session: null,
  devices: [device(id)],
  ...more,
});

/** The database with these reminders due; `finished` is what the service told it. */
function database(due: DueReminder[]) {
  const finished: unknown[] = [];
  const rpc = vi.fn(async (name: string, args?: unknown) => {
    if (name === "take_due_reminders") return { data: due, error: null };
    finished.push(args);
    return { data: null, error: null };
  });
  return { service: new ReminderService({ rpc } as unknown as SupabaseClient), finished };
}

beforeEach(() => {
  vi.mocked(sendPush).mockReset().mockResolvedValue("sent");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

it("sends each reminder to every device of its owner", async () => {
  const { service, finished } = database([task("a", { devices: [device("phone"), device("laptop")] }), task("b")]);
  expect(await service.sendDue()).toEqual({ sent: 2, failed: 0 });
  expect(vi.mocked(sendPush).mock.calls.map(([to]) => to.endpoint).sort()).toEqual(["https://push.test/b", "https://push.test/laptop", "https://push.test/phone"]);
  expect(finished).toEqual([{ p_sent: ["a", "b"], p_gone: [] }]);
});

it("asks for nothing more when nothing is due", async () => {
  const { service, finished } = database([]);
  expect(await service.sendDue()).toEqual({ sent: 0, failed: 0 });
  expect(finished).toEqual([]);
});

it("forgets a device that is gone, and tries again what reached nobody", async () => {
  vi.mocked(sendPush).mockImplementation(async ({ endpoint }) => (endpoint.endsWith("old") ? "gone" : endpoint.endsWith("busy") ? "failed" : "sent"));
  const { service, finished } = database([task("a", { devices: [device("old"), device("new")] }), task("b", { devices: [device("busy")] })]);
  expect(await service.sendDue()).toEqual({ sent: 1, failed: 1 });
  expect(finished).toEqual([{ p_sent: ["a"], p_gone: ["https://push.test/old"] }]);
});

it("goes on with the others when one of them cannot be sent at all", async () => {
  vi.mocked(sendPush).mockRejectedValueOnce(new Error("a key that is no key"));
  const { service, finished } = database([task("bad"), task("good")]);
  expect(await service.sendDue()).toEqual({ sent: 1, failed: 1 });
  expect(finished).toEqual([{ p_sent: ["good"], p_gone: [] }]);
});

it("keeps what has a time for an hour, and what is for the day for four", async () => {
  const { service } = database([task("timed"), task("day", { starts_at: null })]);
  await service.sendDue();
  expect(vi.mocked(sendPush).mock.calls.map(([to, , keep]) => [to.endpoint.slice(-3), keep]).sort()).toEqual([["day", 14400], ["med", 3600]]);
});
