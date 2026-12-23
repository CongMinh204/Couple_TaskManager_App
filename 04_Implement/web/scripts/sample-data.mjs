/**
 * Sample data for trying the app by hand. Writes to the database in .env.local.
 *
 *   npm run sample -- add <email> [a|b]  add sample labels, series, tasks and sub-tasks; the two sets
 *                                      differ, so give each partner their own (default a)
 *   npm run sample -- status <email>   count sample and other tasks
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
  return { sampleTasks: samples, sampleLabels: labels, sampleSeries: series, otherTasks: all - samples };
}

async function remove() {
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
      focus_seconds: o.focus ?? 0,
    });
    (o.subtasks ?? []).forEach(([name, isDone], position) =>
      subtasks.push({ id: newId(), task_id: id, title: name, is_done: isDone, position }),
    );
  };
  const next = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

  if (set === "b") setB({ label, repeat, task });
  else setA({ label, repeat, task });
  return { labels, series, tasks, subtasks };
}

function setA({ label, repeat, task }) {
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
  task("Ôn tập SDD", today, { time: "09:00-11:00", priority: "high", label: study, lead: 15, focus: 3000 });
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
  task("Nộp bài tập tuần", day(-2), { done: "on-time", label: study, focus: 5400 });
  task("Sửa vòi nước", day(-5), { done: "late", label: home });
  task("Chạy bộ công viên", day(-6), { time: "06:00-06:45", done: "on-time" });
  task("Viết báo cáo SRS", day(-9), { time: "13:00-16:00", done: "on-time", label: work, focus: 9000 });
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
}

function setB({ label, repeat, task }) {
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
  task("Chuẩn bị slide họp quý", day(-8), { time: "14:00-17:00", done: "on-time", label: office, focus: 7200 });

  // Series
  const daily = repeat("daily", day(-1), { occurrence_count: 2 });
  task("Đọc sách 30 phút", day(-1), { series: daily, time: "21:00-21:30", priority: "low", label: reading, done: "on-time" });
  task("Đọc sách 30 phút", today, { series: daily, time: "21:00-21:30", priority: "low", label: reading });
  const weekly = repeat("weekly", day(3), { max_count: 8 });
  task("Lớp yoga", day(3), { series: weekly, time: "09:00-10:00", label: gym });
}

// Actions ---------------------------------------------------------------------

if (action === "add") {
  const before = await status();
  if (before.sampleTasks || before.sampleLabels || before.sampleSeries) {
    console.error("This account already has sample data. Run remove first.");
    process.exit(1);
  }
  const data = build();
  try {
    await run(db.from("labels").insert(data.labels));
    await run(db.from("recurrences").insert(data.series));
    await run(db.from("tasks").insert(data.tasks));
    await run(db.from("subtasks").insert(data.subtasks));
  } catch (error) {
    await remove(); // never leave half of it behind
    throw error;
  }
} else if (action === "remove") {
  await remove();
}
console.log(await status());
