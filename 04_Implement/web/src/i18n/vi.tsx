import type { ReactNode } from "react";
import { APP_NAME, SHORT_NAME } from "@/constants/app";
import { dateParts } from "@/lib/calendar";
import { CYCLE } from "@/lib/timer";
import type { Language } from "./languages";

/*
 * Every text of the app in Vietnamese. The other languages have the same names (`Texts`), so that none is forgotten. A
 * text with something in it is a function: each language puts it where it belongs. A number comes as it is, for the
 * plural of the other languages, and where the screen draws it, once more as what it draws (`shown`).
 */

/** A word after a number. Other languages have two, for one and for more. */
const word = (it: string): ((n: number) => string) => () => it;

const WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const SHORT_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function dayMonth(date: string, withYear = false): string {
  const { m, d } = dateParts(date);
  return `${d}/${m}${withYear ? `/${date.slice(2, 4)}` : ""}`;
}

const minutes = (n: number) => `${n} phút`;

/** Inside a sentence. */
const UNITS = { day: "ngày", week: "tuần", month: "tháng" };
type Unit = keyof typeof UNITS;
const CURRENT = { day: "Hôm nay", week: "Tuần này", month: "Tháng này" };

/** The label colours that every palette calls the same. */
const COLORS = { muted: "Nhạt", orange: "Cam", pink: "Hồng", purple: "Tím", blue: "Xanh dương", green: "Xanh lá", brown: "Nâu" };

export const vi = {
  language: "vi" as Language,

  app: {
    about: "Ứng dụng quản lý công việc cho hai người",
  },

  common: {
    back: "Quay lại",
    cancel: "Hủy",
    change: "Đổi",
    close: "Đóng",
    delete: "Xóa",
    /** Closes a window in which everything is saved already. */
    done: "Xong",
    edit: "Sửa",
    failed: "Có lỗi xảy ra. Vui lòng thử lại.",
    loading: "Đang tải…",
    /** The answer to a question. */
    no: "Không",
    save: "Lưu",
    today: "Hôm nay",
  },

  nav: {
    tabs: "Thanh tab",
    tasks: "Hôm nay",
    calendar: "Lịch",
    timer: "Hẹn giờ",
    stats: "Thống kê",
    habits: "Thói quen",
  },

  dates: {
    /** From Sunday on. */
    weekdays: SHORT_WEEKDAYS,
    /** "10/12", with the year "10/12/26" */
    dayMonth,
    /** "T5, 10/12", "T5, 10/12/26" */
    short: (date: string, withYear = false) => `${SHORT_WEEKDAYS[dateParts(date).weekday]}, ${dayMonth(date, withYear)}`,
    /** "Thứ Bảy, 12 tháng 12", "Thứ Bảy, 12 tháng 12, 2026" */
    long: (date: string, withYear = false) => {
      const { y, m, d, weekday } = dateParts(date);
      return `${WEEKDAYS[weekday]}, ${d} tháng ${m}${withYear ? `, ${y}` : ""}`;
    },
    /** The same under the title of a phone, where the trees and the house stand beside it. */
    underTitle: (date: string): string => vi.dates.long(date),
    /** "09/12/2026" */
    numeric: (date: string) => date.split("-").reverse().join("/"),
    /** "Tháng 12, 2026" */
    month: (date: string) => {
      const { y, m } = dateParts(date);
      return `Tháng ${m}, ${y}`;
    },
    /** The same where the switch of a phone stands beside it. */
    shortMonth: (date: string): string => vi.dates.month(date),
    monthName: (m: number) => `Tháng ${m}`,
    /** "7 – 13 tháng 12, 2026"; "30 tháng 11 – 6 tháng 12, 2026" when the days run into the next month. */
    range: (from: string, to: string) => {
      const [a, b] = [dateParts(from), dateParts(to)];
      return `${a.d}${a.m === b.m ? "" : ` tháng ${a.m}`} – ${b.d} tháng ${b.m}, ${b.y}`;
    },
    days: (n: number) => `${n} ngày`,
    dayWord: word("ngày"),
    previousMonth: "Tháng trước",
    nextMonth: "Tháng sau",
  },

  time: {
    minutes,
    minuteWord: word("phút"),
    /** "1 giờ 5 phút", "2 giờ", "50 phút" */
    long: (n: number) => {
      const [h, m] = [Math.floor(n / 60), n % 60];
      return h ? `${h} giờ${m ? ` ${m} phút` : ""}` : minutes(n);
    },
    /** "1g 5p", "2g", "50p" */
    short: (n: number) => [n >= 60 && `${Math.floor(n / 60)}g`, (n < 60 || n % 60 > 0) && `${n % 60}p`].filter(Boolean).join(" "),
    /** "50p" */
    shortMinutes: (n: number) => `${n}p`,
    /** "12g" */
    shortHours: (h: number) => `${h}g`,
    hour: "Giờ",
    minute: "Phút",
    /** For those who hear it: the field in which the time of `label` is typed. */
    typed: (label: string) => `${label}, giờ và phút`,
  },

  /** The system messages (SRS 5.2). */
  messages: {
    MSG01: "Không đăng nhập được. Vui lòng thử lại.",
    MSG02: { task: "Vui lòng nhập tên việc", habit: "Vui lòng nhập tên thói quen", label: "Vui lòng nhập tên nhãn" },
    MSG03: "Giờ kết thúc phải sau giờ bắt đầu",
    MSG04: "Cần kết nối mạng để lưu",
    /** When what is on the screen came, and the day if that was not today. Nothing: it is not known. */
    MSG05: (time?: string, day?: string) =>
      `Đang offline${time ? `, cập nhật lúc ${time}` : ""}${day ? ` ngày ${day}` : ""}`,
    MSG06: { question: "Xóa việc lặp lại", once: "Chỉ lần này", series: "Cả chuỗi" },
    MSG07: { deleted: "Đã xóa", undo: "Hoàn tác" },
    /** Reminders of tasks and habits (BR-20), in two lines. A locked phone shows them to everyone. */
    MSG08: {
      now: (name: string) => `Đến giờ: ${name}`,
      soon: (task: string) => `Sắp tới: ${task}`,
      today: (task: string) => `Hôm nay: ${task}`,
      tomorrow: (task: string) => `Ngày mai: ${task}`,
      at: (time: string) => `Lúc ${time}`,
      allDay: "Việc cả ngày",
      streak: (n: number) => `chuỗi ${n} ngày`,
      private: {
        at: (time: string) => `Bạn có một việc lúc ${time}`,
        today: "Hôm nay bạn có một việc",
        tomorrow: "Ngày mai bạn có một việc",
        tomorrowAt: (time: string) => `Ngày mai bạn có một việc lúc ${time}`,
      },
    },
    MSG09: "Hết giờ tập trung",
    MSG10: "Hết giờ nghỉ",
    MSG11: "Hết giờ. Bắt đầu nghỉ ngắn / nghỉ dài?",
    MSG12: "Không tìm thấy kết quả",
    MSG13: { question: "Xóa hẳn thói quen này?", warning: "Không thể khôi phục" },
    MSG14: (n: number) => `Xóa ${n} việc đã hoàn thành? Không thể khôi phục.`,
    MSG15: (label: string) => `Xóa nhãn ${label}?`,
    MSG16: "Chưa bật được thông báo. Trên iPhone, hãy thêm app vào màn hình chính rồi thử lại.",
    MSG17: (file: string) => `Đã tạo file ${file}`,
    MSG18: "Bạn chỉ có thể xem dữ liệu của người ấy",
    MSG19: "Thời lượng từ 1 đến 180 phút",
    MSG20: "Chưa có việc nào",
    MSG21: "Cần kết nối mạng để thay đổi",
    MSG22: "Đã sao chép mã mời",
    MSG23: (name: string) => `Đã ghép cặp với ${name}`,
    MSG24: "Mã không đúng hoặc đã hết hạn",
    MSG25: "Một trong hai người đã ghép cặp với người khác",
    MSG26: "Bạn nhập sai quá nhiều lần. Thử lại sau 15 phút.",
    MSG27: (name: string) => `Hủy ghép cặp với ${name}? Hai bạn sẽ không còn xem được dữ liệu của nhau.`,
  },

  reminders: {
    /** The first notification of a device, at once: so the person sees that it works. */
    turnedOn: { title: "Đã bật thông báo", body: `${APP_NAME} sẽ nhắc bạn trên máy này` },

    /** In Settings: the switch of this device, and why it cannot be turned on. */
    title: "Thông báo",
    device: "Nhận trên thiết bị này",
    words: `Việc sắp tới, thói quen, hết giờ. Báo cả khi ${APP_NAME} đang đóng.`,
    iphone: { words: `iPhone chỉ nhận thông báo khi mở ${APP_NAME} từ màn hình chính`, end: "Xong thì vào lại đây để bật" },
    /** The words on the screen of the phone, and of the browser. */
    phone: {
      words: `Điện thoại đang chặn thông báo của ${APP_NAME}`,
      open: <>Mở <b>Cài đặt</b> của điện thoại</>,
      choose: <>Chọn <b>Thông báo</b>, rồi chọn <b>{SHORT_NAME}</b></>,
      allow: <>Bật <b>Cho phép thông&nbsp;báo</b></>,
      end: "Xong thì quay lại đây để bật",
    },
    browser: {
      words: `Trình duyệt đang chặn thông báo của ${APP_NAME}`,
      open: "Bấm biểu tượng ở bên trái địa chỉ trang",
      allow: <>Bật <b>Thông báo</b></>,
      end: "Xong thì quay lại đây để bật",
    },
    impossible: "Trình duyệt này không nhận được thông báo",

    /** In a form, under a reminder, while none of the person's devices would show it. */
    off: "Máy này chưa bật thông báo",
    turnOn: "Bật",
  },

  palettes: { snowy: "Đêm tuyết", knit: "Áo len", yule: "Đêm Noel", newyear: "Năm mới", olive: "Ô liu", jungle: "Rừng xanh", diner: "Quán ăn" },

  /** What the label colours are called: some are another colour in another palette. */
  colors: {
    snowy: { "accent-2": "Vàng", accent: "Đỏ", ink: "Xanh thông", ...COLORS },
    knit: { "accent-2": "Vàng", accent: "Xanh thông", ink: "Đỏ rượu", ...COLORS },
    yule: { "accent-2": "Đỏ san hô", accent: "Vàng", ink: "Kem", ...COLORS },
    newyear: { "accent-2": "Vàng", accent: "Hồng đào", ink: "Xanh đêm", ...COLORS },
  },

  fields: {
    color: "Màu",
    findIn: (label: string) => `Tìm trong ${label}`,
    find: "Tìm",
    noOption: "Không tìm thấy",
  },

  /** About the two of a couple. */
  couple: {
    me: "Tôi",
    mine: "Của tôi",
    /** "Của Linh" */
    theirs: (name: string) => `Của ${name}`,
    /** What the switch between the two is for. */
    whose: "Xem dữ liệu của",
    readOnly: "Chỉ xem · giờ đã đổi sang múi giờ của bạn",
    readOnlyDays: (name: string) => `Chỉ xem · ngày tính theo múi giờ của ${name}`,
    privateTask: "Việc riêng tư",
    dayOf: (name: string) => `Ngày của ${name}`,
    whatNow: (name: string) => `${name} đang làm gì`,
    noSession: (name: string) => `Không thấy ${name} trong phiên nào`,
    sessionFailed: "Không tải được phiên đang chạy",
    sessionsDone: (n: number, time: string) => `Đã xong ${n} phiên · ${time}`,
    firstSession: "Phiên đầu tiên hôm nay",
    noFocusToday: "Hôm nay chưa có phiên tập trung nào",
    today: "Hôm nay của hai đứa",
    noTimes: "Chưa ai có việc theo giờ",
    /** Under the all-day tasks that show. */
    andMore: (n: number) => `và ${n} việc nữa`,
    habitsToday: "Thói quen hôm nay",
    /** After "2/5": habits. */
    habitsDone: "xong",
    /** While there is no partner. */
    inviteTitle: "Ghép cặp với người ấy",
    inviteWords: "Để hai bạn xem được ngày của nhau",
  },

  calendar: {
    look: "Kiểu xem",
    views: { month: "Tháng", week: "Tuần", days: "3 ngày" },
    previous: { month: "Tháng trước", week: "Tuần trước", days: "3 ngày trước" },
    next: { month: "Tháng sau", week: "Tuần sau", days: "3 ngày sau" },
    failed: "Không tải được lịch",
    smallMonth: "Lịch tháng thu nhỏ",
    byHour: "Lịch theo giờ",
    /** Before the hours, where there is little room: a long word says where it may be parted. */
    allDay: "Cả ngày",
    pickedDay: "Việc của ngày đã chọn",
    addToDay: "Thêm việc vào ngày này",
    /** For those who hear it. */
    dayWith: (day: string, n: number) => `${day}, ${n ? `${n} việc` : "không có việc"}`,
    more: (n: number) => `+${n} việc`,
  },

  tasks: {
    add: "Thêm việc",
    edit: "Sửa việc",
    details: "Chi tiết việc",
    failed: "Không tải được danh sách việc",
    gone: "Việc này không còn nữa",
    notLoaded: "Không tải được việc này",
    toToday: "Về Hôm nay",
    count: (n: number) => `${n} việc`,
    /** After "2/5". */
    taskWord: word("việc"),
    afterTaskWord: "hôm nay",
    groups: { overdue: "Quá hạn", today: "Hôm nay", upcoming: "Sắp tới" },
    progress: "Tiến độ hôm nay",
    noneToday: "Hôm nay chưa có việc nào",
    noneWithLabel: "Hôm nay không có việc nào với nhãn này",
    byLabel: "Lọc theo nhãn",
    allLabels: "Tất cả",
    sort: "Sắp xếp",
    order: "Thứ tự",
    sorts: { time: "Theo giờ", priority: "Theo ưu tiên" },

    allDay: "Cả ngày",
    due: (day: string) => `Hạn ${day}`,
    done: "Đã xong",
    check: "Đánh dấu xong",
    uncheck: "Bỏ đánh dấu xong",
    checkOf: (title: string) => `Đánh dấu xong: ${title}`,
    uncheckOf: (title: string) => `Bỏ đánh dấu xong: ${title}`,
    deleteOf: (title: string) => `Xóa ${title}`,
    timerFor: (title: string) => `Hẹn giờ cho ${title}`,
    /** For those who hear it. */
    spoken: (title: string, when: string, isDone: boolean) => `${title}, ${when}${isDone ? ", đã xong" : ""}`,

    priority: "Ưu tiên",
    priorities: { high: "Cao", medium: "Vừa", low: "Thấp" },
    label: "Nhãn",
    noLabel: "Không có",
    lead: "Nhắc trước",
    leads: { none: "Không nhắc", 0: "Đúng giờ", 5: "5 phút", 15: "15 phút", 30: "30 phút", 60: "1 giờ", 1440: "1 ngày" },
    remindedBefore: (lead: string) => `Nhắc trước ${lead}`,
    remindedAtStart: "Nhắc đúng giờ",
    /** Of an all-day task, "Đúng ngày, 09:00". The hour of the partner is not known. */
    remindedOnDay: (time?: string) => (time ? `Đúng ngày, ${time}` : "Đúng ngày"),
    remindedDayBefore: (time?: string) => (time ? `Trước 1 ngày, ${time}` : "Trước 1 ngày"),
    repeat: "Lặp lại",
    repeats: { none: "Không lặp", daily: "Hằng ngày", weekly: "Hằng tuần", monthly: "Hằng tháng" },
    /** After one of `repeats`. */
    until: (day: string) => `đến ${day}`,
    times: (n: number) => `${n} lần`,
    private: "Riêng tư",
    on: "Bật",
    off: "Tắt",
    privateHint: "Người ấy sẽ không thấy việc này",
    notes: "Ghi chú",
    subtasks: "Việc con",
    subtasksDone: (done: number, total: number) => `Việc con ${done}/${total}`,
    timeFocused: "Thời gian đã tập trung",
    focused: "Đã tập trung",
    focusedOnThis: "Đã tập trung cho việc này",

    form: {
      name: "Tên việc *",
      addNotes: "Thêm ghi chú",
      date: "Ngày",
      time: "Giờ",
      start: "Bắt đầu",
      end: "Kết thúc",
      repeatEnds: "Kết thúc",
      repeatEnd: "Kết thúc lặp",
      ends: { never: "Không bao giờ", date: "Đến ngày", count: "Sau số lần" },
      lastDay: "Lặp đến ngày",
      times: "Số lần lặp",
      timeWord: word("lần"),
      editRepeating: "Sửa việc lặp lại",
      endTooEarly: (day: string) => `Ngày kết thúc phải từ ${day} trở đi`,
      wrongValue: "Giá trị chưa hợp lệ",
      wrongValues: "Giá trị chưa hợp lệ, vui lòng kiểm tra lại",
      /** For those who hear it. */
      subtask: (n: number, isDone: boolean) => `Việc con ${n}${isDone ? ", đã xong" : ""}`,
      subtaskName: "Tên việc con",
      addSubtask: "Thêm việc con",
      removeSubtask: (n: number) => `Bỏ việc con ${n}`,
    },

    search: {
      title: "Tìm kiếm",
      field: "Tìm việc",
      filter: "Lọc",
      open: "Chưa xong",
      results: "Kết quả",
      count: (n: number) => `${n} kết quả`,
      searching: "Đang tìm…",
      failed: "Không tìm được, thử lại sau",
      how: 'Tìm không cần gõ dấu: "di cho" vẫn ra "Đi chợ". Tìm trong tiêu đề, ghi chú, nhãn và việc con.',
      recent: "Tìm gần đây",
      forget: (words: string) => `Xóa "${words}" khỏi tìm gần đây`,
    },
  },

  habits: {
    add: "Thêm thói quen",
    edit: "Sửa thói quen",
    details: "Chi tiết thói quen",
    failed: "Không tải được thói quen",
    gone: "Thói quen này không còn nữa",
    none: "Chưa có thói quen nào",
    moreOptions: "Thêm tùy chọn",
    archive: "Lưu trữ",
    archived: "Đã lưu trữ",
    archivedNote: "Đã lưu trữ · khôi phục để chấm tiếp",
    restore: "Khôi phục",
    restoreOf: (name: string) => `Khôi phục ${name}`,
    deleteForever: "Xóa hẳn",
    deleteForeverOf: (name: string) => `Xóa hẳn ${name}`,

    /** `shown`: "2/3" */
    sumOfToday: (shown: ReactNode) => <>{shown} xong hôm nay</>,
    done: "Đã xong",
    doneToday: "Đã xong hôm nay",
    openToday: "Chưa xong hôm nay",
    offToday: "Hôm nay nghỉ",
    /** Before "3/8 cốc", on a line of its own and after the name. */
    today: "Hôm nay",
    todaySoFar: "hôm nay",
    startsOn: (day: string) => `Bắt đầu ${day}`,
    startedOn: (day: string) => `Bắt đầu ${day}`,
    oneMore: "Thêm một lần",
    oneLess: "Bớt một lần",
    undoLast: "Đã xong, bỏ lần vừa ghi",

    streak: "Chuỗi",
    noStreak: "Chưa có chuỗi",
    longest: (n: number, shown: ReactNode) => <>Dài nhất {shown} ngày</>,
    /** For those who hear it. */
    doneOfDays: (n: number, days: number) => `Xong ${n} trong ${days} ngày qua`,
    currentStreak: "Chuỗi hiện tại",
    longestStreak: "Dài nhất",
    rate: "Hoàn thành",
    fourWeeks: "4 tuần gần nhất",
    weeks: ["3 tuần trước", "2 tuần trước", "Tuần trước", "Tuần này"],
    month: "Lịch của thói quen",
    fillIn: "Chạm vào ngày đã qua để bổ sung",

    form: {
      name: "Tên thói quen *",
      icon: "Biểu tượng",
      icons: {
        droplet: "Giọt nước",
        book: "Sách",
        moon: "Mặt trăng",
        sparkle: "Lấp lánh",
        flame: "Ngọn lửa",
        cup: "Cốc cà phê",
        sun: "Mặt trời",
        timer: "Đồng hồ",
        history: "Ghi chú",
        habits: "Mầm cây",
        check: "Dấu tích",
        calendar: "Lịch",
        reading: "Đọc sách",
        code: "Lập trình",
      },
      weekdays: "Lặp theo thứ",
      target: "Mục tiêu mỗi ngày",
      unit: "Đơn vị",
      reminder: "Giờ nhắc",
      noReminder: "Không nhắc",
      startDate: "Ngày bắt đầu",
    },
  },

  timer: {
    modes: { countdown: "Hẹn giờ", stopwatch: "Bấm giờ" },
    mode: "Cách đếm",
    failed: "Không tải được hẹn giờ. Kiểm tra kết nối rồi thử lại.",
    types: { focus: "Pomodoro", short_break: "Nghỉ ngắn", long_break: "Nghỉ dài", custom: "Tùy chỉnh" },
    type: "Loại phiên",
    length: "Số phút",
    /** "Phiên 2/4" */
    position: (n: number, of: number) => `Phiên ${n}/${of}`,
    start: "Bắt đầu",
    pause: "Tạm dừng",
    resume: "Tiếp tục",
    stop: "Dừng",
    musicOn: "Nhạc: đang bật",
    musicOff: "Nhạc: đang tắt",
    volume: "Âm lượng nhạc",
    task: "Việc đang tập trung",
    noTask: "Không gắn việc",

    running: "Phiên đang chạy",
    focusing: "Đang tập trung",
    paused: "Đang tạm dừng",
    /** Under the time, in place of when it is over. */
    pausedShort: "Tạm dừng",
    /** After the name of the partner. */
    isFocusing: "đang tập trung",
    isPaused: "đang tạm dừng",
    focusingUntil: (time: string) => `Đang tập trung đến ${time}`,
    doneAt: (time: string) => `xong lúc ${time}`,
    left: (shown: ReactNode) => <>Còn {shown}</>,
    /** For those who hear it. */
    leftOf: (state: string, left: string) => `${state}, còn ${left}`,
    leftOfLink: (state: string, left: string) => `${state}, còn ${left}. Về Hẹn giờ`,

    over: "Hết giờ",
    later: "Để sau",
    next: {
      short_break: { said: "Bạn đã xong một phiên tập trung. Bắt đầu nghỉ ngắn?", action: "Bắt đầu nghỉ ngắn" },
      long_break: { said: `Bạn đã xong ${CYCLE} phiên tập trung. Bắt đầu nghỉ dài?`, action: "Bắt đầu nghỉ dài" },
      focus: { said: "Bạn đã nghỉ xong. Bắt đầu phiên tập trung?", action: "Bắt đầu Pomodoro" },
    },

    /** A session of both at once. */
    together: {
      start: "Học cùng",
      join: "Vào học cùng",
      ask: "Rủ vào học",
      first: "Học trước",
      cancel: "Hủy mời",
      leave: "Rời phiên",

      /** In the ring, in place of the kind of session. */
      waiting: (name: string) => `Đang chờ ${name}`,
      begins: "Cùng bắt đầu",
      focusWith: (name: string) => `Học cùng ${name}`,
      restWith: (name: string) => `Nghỉ cùng ${name}`,
      pausedBy: (name: string) => `${name} đã tạm dừng`,
      pausedByMe: "Bạn đã tạm dừng",

      myTask: "Việc của bạn",
      taskOf: (name: string) => `Việc của ${name}`,
      openUntil: (time: string) => `Lời mời đến ${time}`,
      until: (time: string) => `Đến ${time}`,
      focusing: (name: string) => `${name} đang học`,
      waitsForYou: (name: string) => `${name} đang chờ bạn`,
      see: "Xem lời mời",

      asksYou: (name: string) => `${name} rủ bạn học cùng`,
      joinTitle: (name: string) => `Vào học cùng ${name}`,
      enter: "Vào học",
      stopsOwn: "Phiên đang chạy của bạn sẽ dừng và không được tính",

      leaveTitle: "Rời phiên học cùng?",
      leaveSaid: (name: string) => `${name} vẫn học tiếp. Phiên này không tính vào giờ học của bạn.`,
      stay: "Ở lại",

      over: (time: string) => `Hai bạn vừa học cùng nhau ${time}`,
      restOver: "Hai bạn đã nghỉ xong",
      next: { short_break: "Nghỉ ngắn cùng nhau", long_break: "Nghỉ dài cùng nhau", focus: "Học tiếp cùng nhau" },

      /** What the partner has just done. */
      news: {
        cancelled: (name: string) => `${name} đã hủy lời mời`,
        declined: (name: string) => `${name} để lần sau`,
        missed: (name: string) => `${name} chưa trả lời lời mời`,
        expired: (name: string) => `Lời mời của ${name} đã hết hạn`,
        joined: (name: string) => `${name} đã vào học cùng`,
        paused: (name: string) => `${name} đã tạm dừng`,
        resumed: (name: string) => `${name} đã bấm tiếp tục`,
        left: (name: string) => `${name} đã rời phiên`,
        next: (name: string) => `${name} đã bấm tiếp cho cả hai`,
      },
    },

    lap: "Vòng",
    laps: "Các vòng",
    lapCount: (n: number) => `${n} vòng`,
    lapNumber: (n: number) => `Vòng ${n}`,
    slowest: "chậm nhất",
    fastest: "nhanh nhất",
    noLaps: "Chưa có vòng nào",

    sessions: (n: number) => `${n} phiên`,
    sessionsOfToday: "Phiên hôm nay",
    allOfToday: "Các phiên hôm nay",
    list: "Các phiên",
    noneToday: "Chưa có phiên nào hôm nay",
    withoutTask: "(Không gắn việc)",
    statsOfToday: "Thống kê hôm nay",
    byTask: "Thời gian theo việc",
    /** After the time: "tập trung hôm nay". */
    focusTime: "tập trung",
    focusTimeToday: "tập trung hôm nay",
    average: (n: number) => `TB ${n}p mỗi phiên`,
    /** Of the partner, for those who hear it. */
    sessionOf: (name: string) => `Phiên của ${name}`,
  },

  history: {
    title: "Lịch sử tập trung",
    failed: "Không tải được lịch sử",
    by: "Xem theo",
    periods: { day: "Ngày", week: "Tuần", month: "Tháng" },
    current: CURRENT,
    last: { day: "Hôm qua", week: "Tuần trước", month: "Tháng trước" },
    earlier: "Lùi lại",
    later: "Tới",
    noneYet: (unit: Unit) => `${CURRENT[unit]} chưa có phiên tập trung nào`,
    none: "Không có phiên tập trung nào",
    toLatest: (unit: Unit) => `Xem ${UNITS[unit]} gần nhất có phiên`,
    moreTasks: (n: number) => `Xem thêm ${n} việc`,
    /** A repeating task on several days. */
    together: (days: number) => `Lặp lại · gộp ${days} ngày`,
    repeats: { daily: "Lặp lại hằng ngày", weekly: "Lặp lại hằng tuần", monthly: "Lặp lại hằng tháng" },
    share: (percent: number, unit: Unit) => `${percent}% thời gian trong ${UNITS[unit]}`,
    openTask: "Mở việc này",
    editSession: (time: string) => `Sửa phiên ${time}`,
    deleteSession: "Xóa phiên",
    changeTask: "Đổi việc",
    addTask: "Gắn việc",
    changeTaskTitle: "Đổi việc của phiên này",
    addTaskTitle: "Gắn việc cho phiên này",
    tasksOf: (day: string) => `Việc của ${day}`,
    otherTasks: "Việc khác",
  },

  stats: {
    failed: "Không tải được thống kê",
    /** On phones, where only the first is there. */
    compare: "So sánh",
    compareWith: "2 người",
    compareBoth: "So sánh 2 người",
    span: "Khoảng thời gian",
    periods: { "7d": "7 ngày", month: "Tháng", year: "Năm" },
    custom: "Tùy chọn",
    chooseDays: "Chọn khoảng ngày",

    completed: "Việc hoàn thành",
    noneCompleted: "Chưa có việc nào hoàn thành",
    focus: "Tập trung",
    noFocus: "Chưa có phiên tập trung nào",
    onTime: "Đúng hạn",
    average: "Trung bình",
    perDay: "mỗi ngày",
    perMonth: "mỗi tháng",
    /** The same without room. */
    perDayShort: "/ngày",
    perMonthShort: "/tháng",
    /** What the numbers are of: "7 ngày qua". */
    past: { "7d": "7 ngày qua", month: "30 ngày qua", year: "12 tháng qua" },
    nothingIn: (nothing: string, past: string) => `${nothing} trong ${past}`,
    nothingOn: (nothing: string, day: string) => `${nothing} trong ngày ${day}`,
    nothingBetween: (nothing: string, from: string, to: string) => `${nothing} từ ${from} đến ${to}`,
    /** What they are compared with. */
    before: { "7d": "7 ngày trước", month: "30 ngày trước", year: "năm trước" },
    daysBefore: (n: number) => (n === 1 ? "ngày trước đó" : `${n} ngày trước`),
    same: (before: string) => `Bằng ${before}`,
    /** `change`: "+6" */
    changed: (change: string, before: string) => `${change} so với ${before}`,
    whole: { "7d": "cả 7 ngày", month: "cả 30 ngày", year: "cả 12 tháng" },
    /** Four digits leave no room for the first word. */
    wholeDays: (n: number) => (n === 1 ? "cả ngày" : `${n > 999 ? "" : "cả "}${n} ngày`),

    nothing: "Không có",
    /** The same inside a sentence. */
    nothingSpoken: "không có",
    onTimeCount: (n: number) => `${n} đúng hạn`,
    onTimeAndLate: (onTime: number, late: number) => `${onTime} đúng hạn, ${late} trễ`,
    onTimeOf: (onTime: number, total: number) => `${onTime}/${total} việc`,
    sessions: "Phiên tập trung",
    averageShort: (n: number) => `TB ${n}p`,
    /** For those who hear it: what a chart shows. */
    chart: (measure: string, unit: Unit, name?: string) => `${measure}${name ? ` của ${name}` : ""} theo ${UNITS[unit]}`,

    byLabel: "Theo nhãn",
    otherLabels: (n: number) => `${n} nhãn khác`,
    withoutLabel: "Không có nhãn",
    unpress: "Bỏ chọn cột",
    best: { day: "Ngày nhiều nhất", week: "Tuần nhiều nhất", month: "Tháng nhiều nhất" },
    /** After an amount of time. */
    focusTime: "tập trung",
    shareOf: (percent: number, unit: Unit) => `${percent}% của ${UNITS[unit]}`,
    late: (n: number) => `Trễ ${n} ngày`,
    doneAt: (time: ReactNode) => <>xong {time}</>,
    inProgress: "Đang làm",
    listFailed: "Không tải được danh sách",
    noTasksLeft: "Không còn việc nào",
    noSessionsLeft: "Không còn phiên nào",

    streaks: "Chuỗi ngày",
    streaksOf: (name: string) => `Chuỗi ngày: ${name}`,
    /** After "12 ngày". */
    inARow: "liên tiếp",
    withTasksDone: "có việc xong",
    allHabits: (n: number) => `Xem tất cả ${n} thói quen`,

    range: {
      from: "Từ ngày",
      to: "Đến ngày",
      previous: { days: "Tháng trước", months: "Năm trước", years: "12 năm trước" },
      next: { days: "Tháng sau", months: "Năm sau", years: "12 năm sau" },
      monthsOf: (year: string) => `Các tháng của năm ${year}`,
      years: (from: string, to: string) => `Các năm ${from} – ${to}`,
      chooseMonth: (month: string) => `Chọn tháng, đang là ${month.toLowerCase()}`,
      chooseYear: (year: string) => `Chọn năm, đang là ${year}`,
      show: "Xem",
      /** What a bar of the chart is. */
      bars: (unit: Unit) => `mỗi cột là 1 ${UNITS[unit]}`,
      most: (years: number) => `tối đa ${years} năm`,
    },
  },

  account: {
    open: "Mở menu tài khoản",
    title: "Tài khoản",
    changePhoto: "Đổi ảnh đại diện",
    music: "Danh sách nhạc",
    songs: (n: number) => `${n} bài`,
    allSettings: "Tất cả cài đặt",
    /** The key on keyboards that are not of a Mac. */
    ctrl: "Ctrl",
    signOut: "Đăng xuất",
  },

  settings: {
    title: "Cài đặt",
    close: "Đóng cài đặt",
    sections: { account: "Tài khoản", pairing: "Ghép cặp", general: "Chung", reminders: "Nhắc nhở", timer: "Hẹn giờ", labels: "Nhãn", data: "Dữ liệu" },
    list: "Mục cài đặt",
    find: "Tìm cài đặt",
    failed: "Không tải được cài đặt. Kiểm tra kết nối rồi mở lại.",
    /** Under the sections on phones. */
    hints: {
      account: "Ảnh đại diện, đăng xuất",
      pairedWith: (name: string) => `Đang ghép với ${name}`,
      notPaired: "Chưa ghép cặp",
      general: "Bộ màu, ngày giờ",
      timer: "Thời lượng, nhạc, chuông",
      labels: (n: number) => `${n} nhãn`,
      data: "Xuất file, dọn dẹp",
    },
    /** Other words that the search finds a setting by. */
    alsoFoundBy: {
      photo: "avatar hình",
      signOut: "đăng xuất thoát",
      nickname: "tên",
      shareTimer: "hẹn giờ tập trung",
      palette: "theme noel giáng sinh tết",
      snow: "noel giáng sinh bông tuyết hiệu ứng",
      fireworks: "năm mới tết hoa đào hiệu ứng",
      /** The same in all languages, for those who do not understand the one that is on. */
      language: "ngôn ngữ tiếng language sprache việt vietnamese vietnamesisch english anh englisch deutsch đức german",
      reminders: "thông báo",
      music: "bài hát",
      songs: "nhạc bài hát",
      export: "json csv file",
    },

    profile: "Hồ sơ",
    photo: "Ảnh đại diện",
    /** `name`: of the partner, as below. */
    photoSeen: (name?: string) => `${name ?? "Người ấy"} cũng thấy ảnh này`,
    changePhoto: "Đổi ảnh",
    signedInWith: "Đăng nhập bằng Google",

    partner: "Người ấy",
    pairedSince: (day: string) => `ghép từ ${day}`,
    nickname: "Biệt danh",
    /** `nickname`: none yet when it is null. */
    nicknameSeen: (nickname: string | null) => `${nickname ?? "Chưa đặt"} · chỉ mình bạn thấy`,
    setNickname: "Đặt",
    timeZoneOf: (name: string) => `Múi giờ của ${name}`,
    sharing: "Chia sẻ",
    shareTimer: "Chia sẻ phiên đang chạy",
    shareTimerWords: (name: string) => `${name} thấy đồng hồ và tên việc. Việc riêng tư không hiện tên.`,
    unpair: "Hủy ghép cặp",
    unpairTitle: "Ngừng xem dữ liệu của nhau",
    unpairWords: "Dữ liệu của mỗi người vẫn được giữ",

    invite: "Mời người ấy",
    code: "Mã mời của bạn",
    codeTime: (h: number, m: number) => `Dùng được 1 lần · hết hạn sau ${h} giờ ${m} phút`,
    codeOver: "Mã đã hết hạn, hãy tạo mã mới",
    copyCode: "Sao chép mã",
    copyFailed: "Chưa sao chép được. Hãy giữ vào mã để chép.",
    newCode: "Tạo mã mới",
    haveCode: "Có mã của người ấy?",
    enterCode: "Nhập mã mời",
    enterCodeWords: "Mã gồm 6 ký tự do người ấy gửi cho bạn",
    enterCodeButton: "Nhập mã",

    look: "Giao diện",
    palette: "Bộ màu",
    paletteWords: "Áp dụng trên mọi thiết bị của bạn",
    snow: "Tuyết rơi",
    snowWords: "Xong càng nhiều việc, tuyết rơi càng dày",
    fireworks: "Pháo hoa",
    fireworksWords: "Xong càng nhiều việc, pháo hoa càng rực rỡ",
    language: "Ngôn ngữ",
    languageWords: (name?: string) => `${name ?? "Người ấy"} vẫn dùng ngôn ngữ của mình`,
    dateAndTime: "Ngày giờ",
    weekStart: "Ngày đầu tuần",
    weekStarts: { 1: "Thứ Hai", 7: "Chủ Nhật" },
    weekStartWords: "Dùng cho Lịch và lịch sử theo tuần",
    timeZone: "Múi giờ",
    timeZoneWords: (name?: string) => `Giờ của ${name ?? "người ấy"} cũng đổi sang múi giờ này`,

    taskReminders: "Nhắc việc",
    lead: "Nhắc trước mặc định",
    leadWords: "Áp dụng cho việc mới có giờ",
    allDayReminder: "Giờ nhắc việc cả ngày",
    allDayReminderWords: "Cho việc không đặt giờ",

    sessions: "Phiên",
    lengths: "Thời lượng",
    lengthsNow: (focus: number, short: number, long: number) => `Pomodoro ${focus} · Nghỉ ngắn ${short} · Nghỉ dài ${long} phút`,
    autoStart: "Tự chạy phiên kế tiếp",
    autoStartWords: "Hết phiên là sang nghỉ ngay, không hỏi",
    sound: "Âm thanh",
    music: "Nhạc khi tập trung",
    musicWords: "Không phát trong giờ nghỉ",
    songs: "Bài được phát",
    songsNow: (n: number) => `${n} bài, thứ tự ngẫu nhiên`,
    chooseSongs: "Chọn bài",
    bell: "Chuông báo",
    bells: { single: "Một tiếng ngân", two_notes: "Hai nốt", wind_chime: "Chuông gió", off: "Tắt chuông" },
    bellNow: (bell: string) => `${bell} · khi hết phiên và hết giờ nghỉ`,
    bellOff: "Đang tắt",

    labels: "Nhãn của bạn",
    addLabel: "Thêm nhãn",
    editLabel: "Sửa nhãn",
    editLabelOf: (name: string) => `Sửa nhãn ${name}`,
    ownLabels: (name?: string) => `${name ?? "Người ấy"} có bộ nhãn riêng`,

    backup: "Sao lưu",
    export: "Xuất dữ liệu",
    exportWords: "Tải việc, thói quen và phiên tập trung của bạn",
    exportButton: "Xuất",
    cleanUp: "Dọn dẹp",
    deleteDone: "Xóa việc đã hoàn thành",
    deleteDoneWords: "Không khôi phục được",
    deleteDoneNow: (n: number) => `${n} việc · không khôi phục được`,

    /** In the windows over the settings. */
    popups: {
      exportWords: (name?: string) => `Gồm cả việc riêng tư của bạn, không có dữ liệu của ${name ?? "người ấy"}`,
      format: "Định dạng",
      formats: { json: "Một file đầy đủ", csv: "Mỗi bảng một file, nén thành .zip" },
      download: "Tải file",
      deleteDone: (n: number) => `Xóa ${n} việc đã hoàn thành?`,
      deleteDoneWords: "Không khôi phục được. Thống kê các ngày trước cũng thay đổi theo.",
      deleteDoneButton: (n: number) => `Xóa ${n} việc`,

      labelName: "Tên nhãn",
      labelTaken: "Bạn đã có nhãn tên này",
      deleteLabel: "Xóa nhãn",
      deleteLabelWords: "Các việc đang dùng nhãn này sẽ không còn nhãn",

      nicknameOf: (name: string) => `Biệt danh của ${name}`,
      nicknameWords: (name: string) => `Chỉ mình bạn thấy, hiện thay tên ${name} trong cả app`,
      nicknameEmpty: (name: string) => `Để trống thì hiện tên ${name}`,
      theirCode: "Mã của người ấy",
      enterCode: "Nhập mã của người ấy",
      enterCodeWords: "Không phân biệt chữ hoa, chữ thường",
      pair: "Ghép cặp",
      pairWith: (name: string) => `Ghép cặp với ${name}?`,
      pairWords: "Hai bạn sẽ xem được dữ liệu của nhau, trừ việc riêng tư. Bạn có thể hủy ghép cặp bất cứ lúc nào.",
      unpairFrom: (name: string) => `Hủy ghép cặp với ${name}?`,
      unpairWords: "Hai bạn sẽ không còn xem được dữ liệu của nhau. Dữ liệu của mỗi người vẫn được giữ.",

      photoTypes: "Ảnh JPG, PNG hoặc WebP, tối đa 5 MB",
      choosePhoto: "Chọn ảnh",
      chooseOther: "Chọn ảnh khác",
      placePhoto: "Căn ảnh",
      placePhotoWords: "Kéo ảnh để chọn phần hiện trong vòng tròn",
      shownPart: "Phần ảnh hiện trong vòng tròn",
      zoom: "Phóng to",

      lengths: "Thời lượng phiên",
      lengthsWords: "Mỗi loại từ 1 đến 180 phút",
      less: "Bớt",
      more: "Thêm",
      songsWords: "Chỉ phát các bài có dấu, theo thứ tự ngẫu nhiên",
      songSources: "Nguồn nhạc và giấy phép",
      stopSong: (title: string) => `Dừng ${title}`,
      trySong: (title: string) => `Nghe thử ${title}`,
      playSong: (title: string) => `Phát bài ${title}`,
      bellWords: "Kêu một lần khi hết phiên và khi hết giờ nghỉ",
      tryBell: (bell: string) => `Nghe thử ${bell}`,
    },
  },

  /** Instead of a screen, each in lines for computers. */
  problem: {
    screen: { title: ["Xin lỗi,", "màn này bị lỗi"], more: ["Lỗi đã được báo về để sửa.", "Việc bạn đã lưu vẫn còn nguyên."] },
    data: { title: ["Chưa lấy được dữ liệu"], more: ["Máy chủ đang trục trặc, không phải do máy của bạn.", "Những gì đã lưu không mất."] },
    address: { title: ["Không có trang này"], more: ["Có thể địa chỉ bị gõ nhầm hoặc trang đã đổi chỗ"] },
    retry: "Thử lại",
    toStart: "Về trang chính",
  },

  /** The page for those who are not signed in. */
  landing: {
    logo: `Logo ${APP_NAME}`,
    signIn: "Đăng nhập bằng Google",
    firstTime: "Lần đầu đăng nhập là có tài khoản luôn",

    /** What the page shows first, in the words of the one who made it: phones have the title alone. */
    hero: {
      title: ["Your to-dos,", "side by side"],
      letter:
        "Thân gửi những người bạn con app tôi nghịch dịp giáng sinh này. Có thể dùng cùng người iu work date chill chill lãng mạn tình cảm hoặc ai mà không thích thì dùng 1 mình hay thay người iu bằng bạn thân cũng được.",
      enjoy: "Enjoy",
    },

    guide: {
      dots: "ba chấm ngang",
      dotsUpright: "ba chấm dọc",
      title: "Thêm vào màn hình chính",
      words: "Mở như một app, không phải gõ\u00a0địa\u00a0chỉ",
      install: `Cài đặt ${SHORT_NAME}`,
      /** The words on the screen of the phone, as its maker translates them. */
      iphone: {
        share: (dots: ReactNode) => <>Bấm {dots} rồi chọn <b>Chia&nbsp;sẻ</b></>,
        shareOr: "Máy cũ: bấm thẳng Chia\u00a0sẻ",
        add: <>Kéo xuống, chọn <b>Thêm vào Màn&nbsp;hình&nbsp;chính</b></>,
        confirm: <>Bấm <b>Thêm</b>, mở biểu tượng mới rồi đăng&nbsp;nhập</>,
        confirmKey: "Thêm",
      },
      android: {
        menu: (dots: ReactNode) => <>Bấm {dots} ở góc trên bên phải</>,
        add: <>Chọn <b>Cài đặt và tạo lối tắt</b></>,
        addOr: "Hoặc: Thêm vào màn\u00a0hình\u00a0chính",
        confirm: <>Bấm <b>Cài đặt</b></>,
        confirmKey: "Cài đặt",
      },
      /** Out of another app into the browser. */
      outside: {
        title: (browser: string) => `Mở bằng ${browser} để đăng nhập`,
        words: "Google không cho đăng nhập ngay trong Zalo hay Messenger",
        menu: (dots: ReactNode, dotsUpright: ReactNode) => <>Bấm {dots} hoặc {dotsUpright} ở góc màn&nbsp;hình</>,
        open: <>Chọn <b>mở bằng trình duyệt</b></>,
        openOr: (browser: string) => `Hoặc: Mở trong ${browser}`,
        copyHint: (browser: string) => `Không thấy nút đó? Chép địa chỉ rồi dán vào ${browser}.`,
        copy: "Sao chép",
        copied: "Đã chép địa chỉ",
        copyFailed: (address: ReactNode) => <>Chưa chép được. Giữ vào địa chỉ để chép: {address}</>,
      },
    },

    days: {
      title: "Thấy ngày của nhau",
      /** On phones it comes before anything else about the app. */
      wordsPhone:
        `${APP_NAME} là nơi quản lý công việc cho đúng hai người. Việc của Minh nằm ngay trên máy của Xiao Baoo, xem được chứ không sửa được, giờ tự đổi theo từng máy.`,
      words: "Việc của Minh nằm ngay trên máy của Xiao Baoo, xem được chứ không sửa được. Hai đứa ở hai múi giờ thì giờ tự đổi theo từng máy.",
      /** Xiao Baoo's phone is under the words on phones, and beside them on computers: `side` shows one of the two. */
      try: (side: (down: string, beside: string) => ReactNode) => <>Quà bất ngờ thì bật Riêng tư. Thử tắt đi rồi nhìn {side("xuống", "sang")} máy của Xiao Baoo.</>,
      /** Of Minh, and of Xiao Baoo. */
      devices: ["Máy của Minh", "Máy của Xiao Baoo, đang ở Hangzhou"],
    },
    focus: {
      title: "Biết khi nào nên nhắn",
      words: "Xiao Baoo bấm giờ làm báo cáo, máy của bạn hiện đồng hồ đang đếm và việc Xiao Baoo đang làm. Hết phiên rồi hẵng nhắn.",
      music: "Trong phiên có nhạc không lời, hết giờ có một tiếng chuông nhẹ",
    },
    streaks: {
      title: "Giữ lửa mỗi ngày",
      words: "Mỗi thói quen có một ngọn lửa. Chuỗi ngày càng dài, lửa cháy càng mạnh.",
      flames: "Ngọn lửa sau 3, 12 và 40 ngày",
    },
    week: {
      title: "Tuần này ai chăm hơn?",
      words: "Bật So sánh là thấy số việc hai đứa làm xong mỗi ngày, cạnh nhau",
    },
    end: {
      title: "Hai người, một mã",
      you: "Bạn",
      partner: "Người ấy",
      steps: [
        { title: "Đăng nhập bằng Google", words: "Lần đầu là có tài khoản luôn" },
        { title: "Gửi mã cho người ấy", words: "Mã có 6 ký tự, dùng được 24 giờ" },
        { title: "Người ấy nhập mã", words: "Thành một cặp, từ đó thấy ngày của nhau" },
      ],
    },

    /** The day of Minh and Xiao Baoo, as an example. */
    samples: {
      tasksToday: (count: string) => `${count} việc hôm nay`,
      meeting: "Họp giao ban sáng",
      report: "Gửi báo cáo tuần",
      gym: "Tập gym",
      reading: "Đọc sách 30 phút",
      market: "Đi chợ mua đồ ăn tối",
      run: "Chạy bộ 5 km",
      exam: "Ôn thi cuối kỳ",
      gift: "Mua quà cho Xiao Baoo",
      study: "Học",
      habit: "Đọc sách",
      pages: "trang",
    },
  },
};

/** What a language has to have. */
export type Texts = typeof vi;
