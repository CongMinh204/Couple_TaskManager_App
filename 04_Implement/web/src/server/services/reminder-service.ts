import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { textsOf } from "@/i18n/texts";
import { reportProblem } from "@/server/http/report-problem";
import { reminderMessage, type DueReminder } from "@/server/push/reminder-message";
import { sendPush } from "@/server/push/web-push";

const HOUR = 60 * 60;

/** The work of the job (SDD 3.5.2). It is for everyone, so `db` is the client that RLS does not limit. */
export class ReminderService {
  constructor(private readonly db: SupabaseClient) {}

  /**
   * UC-20, UC-22: sends what is due to every device of its owner and to nobody else (BR-20). What reached none of them
   * is due again a minute later, for ten minutes.
   */
  async sendDue(): Promise<{ sent: number; failed: number }> {
    const { data, error } = await this.db.rpc("take_due_reminders");
    if (error) throw error;
    const due = data as DueReminder[];
    if (due.length === 0) return { sent: 0, failed: 0 };

    const sent: string[] = [];
    const gone: string[] = [];
    await Promise.all(
      due.map(async (reminder) => {
        try {
          const message = reminderMessage(await textsOf(reminder.language), reminder);
          // A phone that is off or offline: what is about an hour is of no use long after it.
          const keep = (reminder.starts_at || reminder.session ? 1 : 4) * HOUR;
          const results = await Promise.all(
            reminder.devices.map(async ({ endpoint, ...keys }) => {
              const result = await sendPush({ endpoint, keys }, message, keep);
              if (result === "gone") gone.push(endpoint);
              return result;
            }),
          );
          if (results.includes("sent")) sent.push(reminder.id);
        } catch (failure) {
          // The others are sent all the same.
          console.error(failure);
          await reportProblem(failure);
        }
      }),
    );

    const done = await this.db.rpc("finish_reminders", { p_sent: sent, p_gone: gone });
    if (done.error) throw done.error;
    return { sent: sent.length, failed: due.length - sent.length };
  }
}
