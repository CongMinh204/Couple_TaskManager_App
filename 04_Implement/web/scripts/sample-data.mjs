/**
 * Sample data for trying the app by hand. Writes to the database in .env.local, and adds nothing to the real one.
 *
 *   npm run sample -- add <email> [a|b]  add sample labels, series, tasks, sub-tasks, timer sessions and
 *                                      habits; the two sets differ, so give each partner their own
 *                                      (default a). An account that has the sample tasks already gets
 *                                      the sessions and the habits it is missing
 *   npm run sample -- status <email>   count the sample and the other rows
 *   npm run sample -- remove <email>   delete the sample data only
 *
 * Every sample row has an id in a reserved range (cafe0000-0000-4000-8000-…), so "remove" finds it
 * even after its title was edited. Occurrences the app creates while a sample series is being
 * ticked get normal ids; they are found through the series.
 */
import { createClient } from "@supabase/supabase-js";

const PREFIX = "cafe0000-0000-4000-8000-";
const FIRST = `${PREFIX}000000000000`;
const LAST = `${PREFIX}ffffffffffff`;
const TAG = "[Mẫu]";

const [action, email, set = "a"] = process.argv.slice(2);
if (!["add", "status", "remove"].includes(action) || !email || !["a", "b"].includes(set)) {
  console.error("Usage: npm run sample -- <add|status|remove> <email> [a|b]");
  process.exit(1);
}

// The project of the official site (README, "Two databases"). "status" and "remove" still work there.
if (action === "add" && process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("qlnuasnivpkgypkbjfju")) {
  console.error('This is the real database. Sample data goes into the one for trying things: README, "Two databases".');
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function run(query) {
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return data ?? count;
}

const user = await run(db.from("users").select("id, time_zone").eq("email", email).maybeSingle());
if (!user) {
  console.error("No account with this email.");
  process.exit(1);
}

// Ids: 8 hex digits of the user, then a 4-digit counter.
let counter = 0;
const newId = () => PREFIX + user.id.replaceAll("-", "").slice(0, 8) + (++counter).toString(16).padStart(4, "0");
const sampleRows = (query) => query.eq("owner_id", user.id).gte("id", FIRST).lte("id", LAST);

async function status() {
  const samples = await run(sampleRows(db.from("tasks").select("*", { count: "exact", head: true })));
  const all = await run(db.from("tasks").select("*", { count: "exact", head: true }).eq("owner_id", user.id));
  const labels = await run(sampleRows(db.from("labels").select("*", { count: "exact", head: true })));
  const series = await run(sampleRows(db.from("recurrences").select("*", { count: "exact", head: true })));
  const sessions = await run(sampleRows(db.from("timer_sessions").select("*", { count: "exact", head: true })));
  const allSessions = await run(db.from("timer_sessions").select("*", { count: "exact", head: true }).eq("owner_id", user.id));
  const habits = await run(sampleRows(db.from("habits").select("*", { count: "exact", head: true })));
  const allHabits = await run(db.from("habits").select("*", { count: "exact", head: true }).eq("owner_id", user.id));
  return {
    sampleTasks: samples,
    sampleLabels: labels,
    sampleSeries: series,
    sampleSessions: sessions,
    sampleHabits: habits,
    otherTasks: all - samples,
    otherSessions: allSessions - sessions,
    otherHabits: allHabits - habits,
  };
}

async function remove() {
  await run(sampleRows(db.from("habits").delete())); // the checks go with their habit
  await run(sampleRows(db.from("timer_sessions").delete()));
  const series = (await run(sampleRows(db.from("recurrences").select("id")))).map((r) => r.id);
  if (series.length) await run(db.from("tasks").delete().eq("owner_id", user.id).in("series_id", series));
  await run(sampleRows(db.from("tasks").delete())); // sub-tasks go with their task
  await run(sampleRows(db.from("recurrences").delete()));
  await run(sampleRows(db.from("labels").delete()));
}

// Dates in the owner's zone -------------------------------------------------

const today = new Intl.DateTimeFormat("en-CA", { timeZone: user.time_zone }).format(new Date());

function day(offset) {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** The instant of a local date and time in the owner's zone. */
function instant(date, time) {
  const asUtc = new Date(`${date}T${time}:00Z`);
  const local = new Date(`${asUtc.toLocaleString("sv-SE", { timeZone: user.time_zone }).replace(" ", "T")}Z`);
  return new Date(asUtc.getTime() - (local.getTime() - asUtc.getTime())).toISOString();
}

/** 1 = Monday … 7 = Sunday. */
const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

/** The next date that is the 31st, to try the end-of-month rule (BR-14). */
function next31st() {
  for (let i = 0; ; i++) if (day(i).endsWith("-31")) return day(i);
}

// Data ------------------------------------------------------------------------

function build() {
  const labels = [];
  const series = [];
  const tasks = [];
  const subtasks = [];
  const sessions = [];
  const habits = [];
  const checks = [];

  const label = (name, color) => {
    const id = newId();
    labels.push({ id, owner_id: user.id, name: `${TAG} ${name}`, color });
    return id;
  };
  const repeat = (type, anchor, rest = {}) => {
    const id = newId();
    series.push({ id, owner_id: user.id, repeat_type: type, anchor_date: anchor, end_date: null, max_count: null, occurrence_count: 1, ...rest });
    return id;
  };
  /** time: "09:00-10:30" or absent for all day; done: "on-time" | "late". */
  const task = (title, date, o = {}) => {
    const id = newId();
    const [start, end] = o.time?.split("-") ?? [];
    const late = o.done === "late";
    tasks.push({
      id,
      owner_id: user.id,
      title: `${TAG} ${title}`,
      notes: o.notes ?? null,
      due_date: date,
      is_all_day: !o.time,
      start_at: start ? instant(date, start) : null,
      end_at: end ? instant(date, end) : null,
      lead_minutes: o.lead ?? null,
      priority: o.priority ?? "medium",
      label_id: o.label ?? null,
      series_id: o.series ?? null,
      is_private: o.private ?? false,
      status: o.done ? "done" : "todo",
      completed_at: o.done ? instant(late ? next(date) : date, date === today ? "00:05" : "20:00") : null,
      is_on_time: o.done ? !late : null,
      focus_seconds: 0, // countFocus() adds up the sessions
    });
    (o.subtasks ?? []).forEach(([name, isDone], position) =>
      subtasks.push({ id: newId(), task_id: id, title: name, is_done: isDone, position }),
    );
  };
  const next = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  /** A completed session; `about` is a task's title. What has not ended yet is left out. */
  const session = (type, date, time, minutes, about) => {
    const id = newId();
    const start = Date.parse(instant(date, time));
    const end = start + minutes * 60_000;
    if (end > Date.now()) return;
    // Of a series, the occurrence of that day.
    const named = tasks.filter((t) => t.title === `${TAG} ${about}`);
    const at = (ms) => new Date(ms).toISOString();
    sessions.push({
      id,
      owner_id: user.id,
      task_id: (named.find((t) => t.due_date === date) ?? named[0])?.id ?? null,
      session_type: type,
      duration_minutes: minutes,
      started_at: at(start),
      ends_at: at(end),
      completed_at: at(end),
      status: "completed",
    });
  };
  /** Pomodoros of 25 minutes with breaks of 5 between them, and a long break after the 4th. */
  const pomodoros = (date, time, count, about) => {
    let [h, m] = time.split(":").map(Number);
    const add = (type, minutes, title) => {
      session(type, date, `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, minutes, title);
      h += Math.floor((m + minutes) / 60);
      m = (m + minutes) % 60;
    };
    for (let i = 1; i <= count; i++) {
      add("focus", 25, about);
      if (i % 4 === 0) add("long_break", 15);
      else if (i < count) add("short_break", 5);
    }
  };

  /**
   * A habit that started `since` days ago. Its due days up to yesterday, or up to `until` days ago, reached the
   * target; `counts` has the checks of the days that differ, { 13: 5 } being five checks 13 days ago.
   */
  const habit = (name, icon, color, { since, until = 1, counts = {}, weekdays = [1, 2, 3, 4, 5, 6, 7], target = 1, unit = null, time = null, archived = false }) => {
    const id = newId();
    habits.push({
      id,
      owner_id: user.id,
      name: `${TAG} ${name}`,
      icon,
      color,
      weekdays,
      daily_target: target,
      unit,
      reminder_time: time,
      start_date: day(-since),
      is_archived: archived,
      created_at: new Date(Date.now() + habits.length).toISOString(), // the app lists them in this order
    });
    for (let back = since; back >= 0; back--) {
      const date = day(-back);
      const count = counts[back] ?? (back >= until && weekdays.includes(weekday(date)) ? target : 0);
      if (count) checks.push({ habit_id: id, owner_id: user.id, log_date: date, count });
    }
  };

  const fill = { label, repeat, task, session, pomodoros, habit };
  if (set === "b") setB(fill);
  else setA(fill);
  return { labels, series, tasks, subtasks, sessions, habits, checks };
}

/** Three weekdays that are not today's, for a habit that rests today. */
const restToday = [1, 3, 5].map((n) => ((weekday(today) - 1 + n) % 7) + 1).sort();

function setA({ label, repeat, task, session, pomodoros, habit }) {
  const study = label("Học tập", "accent");
  const home = label("Việc nhà", "accent-2");
  const work = label("Công việc", "ink");
  const us = label("Hai đứa", "muted");

  // Overdue
  task("Trả sách thư viện", day(-3), { priority: "high", label: study });
  task("Đóng tiền điện", day(-1), { label: home, notes: "Kiểm tra nhóm Quá hạn." });

  // Today: all-day, timed, overlapping, done, private
  task("Đi chợ mua đồ ăn", today, { label: home, subtasks: [["Rau", true], ["Thịt", false], ["Trái cây", false]] });
  task("Uống đủ 2 lít nước", today, { priority: "low", done: "on-time" });
  task("Ôn tập SDD", today, { time: "09:00-11:00", priority: "high", label: study, lead: 15 });
  task("Họp nhóm đồ án", today, { time: "10:00-11:30", label: work, lead: 30, notes: "Trùng giờ với Ôn tập SDD để thử hai việc cạnh nhau." });
  task("Gọi điện cho mẹ", today, { time: "20:00-20:30", lead: 5 });
  task("Mua quà bất ngờ", today, { private: true, priority: "high", notes: "Việc riêng tư: người ấy không được thấy." });

  // Coming days (Upcoming, week view, next month)
  task("Xem phim cùng nhau", day(1), { time: "19:30-21:45", label: us, lead: 60 });
  task("Nộp báo cáo", day(2), { time: "14:00-15:00", priority: "high", label: work, lead: 1440 });
  task("Dọn phòng", day(3), { priority: "low", label: home, subtasks: [["Giặt chăn", false], ["Lau bàn", false]] });
  task("Cà phê sáng", day(5), { time: "06:30-07:15", label: us });
  task("Khám răng", day(9), { time: "15:00-15:30", lead: 60, private: true });
  task("Đặt vé về quê", day(20), { priority: "high" });
  task("Kỷ niệm ngày quen nhau", day(35), { label: us });

  // Done earlier: on time and late
  task("Nộp bài tập tuần", day(-2), { done: "on-time", label: study });
  task("Sửa vòi nước", day(-5), { done: "late", label: home });
  task("Chạy bộ công viên", day(-6), { time: "06:00-06:45", done: "on-time" });
  task("Viết báo cáo SRS", day(-9), { time: "13:00-16:00", done: "on-time", label: work });
  task("Gia hạn thẻ xe", day(-12), { done: "late", priority: "high" });

  // Series: tick today's occurrence to create the next one (BR-13)
  const daily = repeat("daily", day(-2), { max_count: 10, occurrence_count: 3 });
  task("Học 10 từ tiếng Anh", day(-2), { series: daily, done: "on-time", label: study });
  task("Học 10 từ tiếng Anh", day(-1), { series: daily, done: "on-time", label: study });
  task("Học 10 từ tiếng Anh", today, { series: daily, label: study });
  const weekly = repeat("weekly", day(-7), { occurrence_count: 2 });
  task("Tưới cây", day(-7), { series: weekly, time: "17:00-17:15", done: "on-time", label: home });
  task("Tưới cây", today, { series: weekly, time: "17:00-17:15", label: home });
  const monthly = repeat("monthly", next31st());
  task("Tổng kết chi tiêu tháng", next31st(), { series: monthly, notes: "Lặp ngày 31: tháng ngắn hơn rơi vào ngày cuối tháng." });

  // Timer. After the tasks: rows added by an older version of this script keep their ids.
  pomodoros(today, "09:00", 2, "Ôn tập SDD");
  pomodoros(today, "14:00", 1);
  session("custom", today, "16:10", 20, "Mua quà bất ngờ"); // private: the partner sees no name
  pomodoros(day(-1), "08:00", 4, "Học 10 từ tiếng Anh");
  session("custom", day(-1), "20:15", 45);
  session("custom", day(-2), "19:00", 40, "Nộp bài tập tuần");
  session("custom", day(-3), "19:30", 50, "Nộp bài tập tuần");
  pomodoros(day(-4), "10:00", 3);
  session("custom", day(-6), "15:00", 90);
  pomodoros(day(-7), "08:30", 2);
  pomodoros(day(-9), "13:00", 6, "Viết báo cáo SRS");
  pomodoros(day(-11), "20:00", 2);
  session("custom", day(-13), "09:00", 60);
  for (const [back, count] of [[17, 4], [19, 2], [24, 3], [30, 5], [33, 1], [38, 4], [45, 2], [51, 3]]) pomodoros(day(-back), "09:30", count);
  for (const [back, minutes] of [[66, 120], [74, 45], [98, 90], [127, 60], [140, 30]]) session("custom", day(-back), "20:00", minutes);

  // Habits. Last, for the same reason.
  habit("Uống nước", "droplet", "accent-2", { since: 75, target: 8, unit: "ly", time: "09:00", counts: { 31: 6, 13: 5, 0: 5 } });
  habit("Đọc sách", "book", "accent", { since: 40, target: 20, unit: "trang", time: "21:30", counts: { 26: 10, 7: 0 } });
  habit("Ngủ trước 23h", "moon", "ink", { since: 30, counts: { 17: 0, 4: 0, 0: 1 } }); // done today
  habit("Tập gym", "flame", "accent", { since: 45, weekdays: restToday, time: "17:30", counts: { 20: 0, 21: 0, 22: 0 } });
  habit("Dậy sớm", "sun", "muted", { since: -3 }); // starts in three days
  habit("Học tiếng Anh", "cup", "muted", { since: 80, until: 52, counts: { 70: 0, 61: 0 }, archived: true });
}

function setB({ label, repeat, task, session, pomodoros, habit }) {
  const office = label("Đi làm", "accent");
  const gym = label("Gym", "accent-2");
  const reading = label("Đọc sách", "ink");
  const family = label("Gia đình", "muted");

  // Overdue
  task("Đặt vé tàu về quê", day(-1), { priority: "high", label: family });

  // Today
  task("Gửi báo cáo tuần", today, { priority: "high", label: office, subtasks: [["Tổng hợp số liệu", true], ["Gửi mail cho sếp", false]] });
  task("Họp giao ban sáng", today, { time: "08:00-08:30", label: office, done: "on-time" });
  task("Tập gym", today, { time: "17:30-18:30", priority: "low", label: gym, lead: 30 });
  task("Gói quà Giáng sinh", today, { time: "21:30-22:00", private: true, notes: "Việc riêng tư: người ấy không được thấy." });

  // Coming days
  task("Ăn tối với gia đình", day(1), { time: "18:30-20:00", label: family, lead: 60 });
  task("Phỏng vấn ứng viên", day(2), { time: "10:00-11:00", priority: "high", label: office, lead: 15 });
  task("Gặp khách hàng", day(2), { time: "10:30-12:00", label: office, notes: "Trùng giờ với Phỏng vấn ứng viên." });
  task("Mua giày chạy bộ", day(4), { priority: "low", label: gym });
  task("Đón mẹ ở sân bay", day(6), { time: "22:15-23:30", priority: "high", label: family, lead: 60 });
  task("Khám sức khỏe định kỳ", day(12), { time: "07:30-09:30", private: true });
  task("Du lịch Đà Lạt", day(25), { subtasks: [["Đặt phòng", false], ["Thuê xe máy", false]] });

  // Done earlier
  task("Nộp hồ sơ thuế", day(-3), { done: "late", priority: "high", label: office });
  task("Rửa xe", day(-4), { done: "on-time" });
  task("Chuẩn bị slide họp quý", day(-8), { time: "14:00-17:00", done: "on-time", label: office });

  // Series
  const daily = repeat("daily", day(-1), { occurrence_count: 2 });
  task("Đọc sách 30 phút", day(-1), { series: daily, time: "21:00-21:30", priority: "low", label: reading, done: "on-time" });
  task("Đọc sách 30 phút", today, { series: daily, time: "21:00-21:30", priority: "low", label: reading });
  const weekly = repeat("weekly", day(3), { max_count: 8 });
  task("Lớp yoga", day(3), { series: weekly, time: "09:00-10:00", label: gym });

  // Timer. After the tasks: rows added by an older version of this script keep their ids.
  pomodoros(today, "08:30", 4, "Gửi báo cáo tuần");
  session("custom", today, "14:00", 45, "Gói quà Giáng sinh"); // private: the partner sees no name
  pomodoros(today, "16:00", 1);
  pomodoros(day(-1), "09:00", 3);
  session("custom", day(-1), "21:00", 30, "Đọc sách 30 phút");
  pomodoros(day(-2), "14:00", 2);
  pomodoros(day(-3), "08:30", 4, "Nộp hồ sơ thuế");
  session("custom", day(-5), "20:00", 60);
  pomodoros(day(-6), "10:00", 2);
  session("custom", day(-8), "14:00", 60, "Chuẩn bị slide họp quý");
  session("custom", day(-8), "15:15", 60, "Chuẩn bị slide họp quý");
  pomodoros(day(-10), "09:00", 5);
  pomodoros(day(-13), "15:30", 2);
  for (const [back, count] of [[15, 3], [18, 1], [22, 4], [26, 2], [31, 4], [37, 6], [44, 3], [50, 2]]) pomodoros(day(-back), "08:45", count);
  for (const [back, minutes] of [[62, 75], [80, 150], [101, 40], [119, 100], [146, 60]]) session("custom", day(-back), "19:30", minutes);

  // Habits. Last, for the same reason.
  habit("Tập yoga", "sparkle", "accent", { since: 50, time: "06:30", counts: { 28: 0, 12: 0, 0: 1 } }); // done today
  habit("Tưới cây", "habits", "accent-2", { since: 35, target: 2, unit: "lần", counts: { 9: 1, 3: 1, 0: 1 } });
  habit("Viết nhật ký", "history", "ink", { since: 20, time: "22:00", counts: { 1: 0 } }); // missed yesterday
  habit("Học guitar", "timer", "muted", { since: 60, weekdays: restToday });
  habit("Đi bộ sau bữa tối", "sun", "accent-2", { since: 90, until: 45, counts: { 66: 0 }, archived: true });
}

// Actions ---------------------------------------------------------------------

/** Sessions for the sample tasks that are there and still have the name they were added with. */
async function addSessions({ tasks, sessions }) {
  const titles = new Map((await run(sampleRows(db.from("tasks").select("id, title")))).map((t) => [t.id, t.title]));
  const known = new Set(tasks.filter((t) => titles.get(t.id) === t.title).map((t) => t.id));
  await run(db.from("timer_sessions").insert(sessions.map((s) => (known.has(s.task_id) ? s : { ...s, task_id: null }))));
  await countFocus();
}

/** The focus time of the sample tasks: breaks do not count (BR-26). */
async function countFocus() {
  const done = await run(
    db.from("timer_sessions").select("task_id, duration_minutes").eq("owner_id", user.id).eq("status", "completed")
      .in("session_type", ["focus", "custom"]).gte("task_id", FIRST).lte("task_id", LAST),
  );
  const seconds = {};
  for (const s of done) seconds[s.task_id] = (seconds[s.task_id] ?? 0) + s.duration_minutes * 60;
  for (const [id, focus_seconds] of Object.entries(seconds)) await run(db.from("tasks").update({ focus_seconds }).eq("id", id));
}

if (action === "add") {
  const before = await status();
  const started = before.sampleTasks || before.sampleLabels || before.sampleSeries;
  if (started && before.sampleSessions && before.sampleHabits) {
    console.error("This account already has sample data. Run remove first.");
    process.exit(1);
  }
  const data = build();
  try {
    if (!started) {
      await run(db.from("labels").insert(data.labels));
      await run(db.from("recurrences").insert(data.series));
      await run(db.from("tasks").insert(data.tasks));
      await run(db.from("subtasks").insert(data.subtasks));
    }
    if (!before.sampleSessions) await addSessions(data);
    if (!before.sampleHabits) {
      await run(db.from("habits").insert(data.habits));
      await run(db.from("habit_logs").insert(data.checks));
    }
  } catch (error) {
    // Never leave half of it behind.
    if (!started) await remove();
    else if (!before.sampleHabits) await run(sampleRows(db.from("habits").delete()));
    throw error;
  }
} else if (action === "remove") {
  await remove();
}
console.log(await status());
