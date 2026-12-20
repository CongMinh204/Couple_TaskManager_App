import "server-only";
import { supabaseAdmin } from "@/server/persistence/supabase-admin";
import { sendPush, type PushTarget } from "@/server/push/web-push";

interface DueRow {
  id: number;
  subscription: { id: number; endpoint: string; p256dh: string; auth: string };
}

export async function runSpikeDispatch() {
  const db = supabaseAdmin();
  const startedAt = new Date();

  const due = await db
    .from("spike_scheduled_pushes")
    .select("id, subscription:spike_push_subscriptions!inner(id, endpoint, p256dh, auth)")
    .is("sent_at", null)
    .lte("due_at", startedAt.toISOString())
    .limit(50)
    .returns<DueRow[]>();
  if (due.error) throw due.error;

  let sent = 0;
  let gone = 0;
  let failed = 0;
  for (const row of due.data) {
    const target: PushTarget = {
      endpoint: row.subscription.endpoint,
      keys: { p256dh: row.subscription.p256dh, auth: row.subscription.auth },
    };
    const result = await sendPush(target, {
      title: "Cúp pồ · thử thông báo",
      body: `Gửi lúc ${startedAt.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} bởi tác vụ mỗi phút`,
      url: "/spike",
      tag: `spike-${row.id}`,
    });
    if (result === "sent") sent++;
    if (result === "failed") failed++;
    if (result === "gone") {
      gone++;
      await db.from("spike_push_subscriptions").delete().eq("id", row.subscription.id);
      continue;
    }
    await db
      .from("spike_scheduled_pushes")
      .update({ sent_at: new Date().toISOString(), result })
      .eq("id", row.id);
  }

  const heartbeat = await db.from("spike_heartbeats").insert({ sent, gone, failed });
  if (heartbeat.error) throw heartbeat.error;

  return { ok: true, due: due.data.length, sent, gone, failed };
}
