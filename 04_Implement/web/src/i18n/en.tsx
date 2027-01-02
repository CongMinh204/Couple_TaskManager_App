import { APP_NAME, SHORT_NAME } from "@/constants/app";
import { dateParts } from "@/lib/calendar";
import { CYCLE } from "@/lib/timer";
import { vi, type Texts } from "./vi";

/* Every text of the app in British English: the day comes before the month, a day has 24 hours. */

/** A word after a number: "task" after 1, "tasks" after any other. */
const word =
  (one: string, more = `${one}s`) =>
  (n: number) =>
    n === 1 ? one : more;

const counted =
  (one: string, more?: string) =>
  (n: number): string =>
    `${n} ${word(one, more)(n)}`;

const tasks = counted("task");
const sessions = counted("session");
const days = counted("day");
const songs = counted("song");

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function dayMonth(date: string, withYear = false): string {
  const { m, d } = dateParts(date);
  return `${d}/${m}${withYear ? `/${date.slice(2, 4)}` : ""}`;
}

const minutes = (n: number) => `${n} min`;

/** "Linh’s", or of the partner who has no name yet. */
const of = (name?: string) => (name ? `${name}’s` : "your partner’s");

const COLORS = { muted: "Pale", orange: "Orange", pink: "Pink", purple: "Purple", blue: "Blue", green: "Green", brown: "Brown" };

export const en: Texts = {
  language: "en",

  app: {
    about: "A to-do app for two",
  },

  common: {
    back: "Back",
    cancel: "Cancel",
    change: "Change",
    close: "Close",
    delete: "Delete",
    done: "Done",
    edit: "Edit",
    failed: "Something went wrong. Please try again.",
    loading: "Loading…",
    no: "No",
    save: "Save",
    today: "Today",
  },

  nav: {
    tabs: "Tabs",
    tasks: "Today",
    calendar: "Calendar",
    timer: "Timer",
    stats: "Stats",
    habits: "Habits",
  },

  dates: {
    weekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    dayMonth,
    /** "Thu, 10/12" */
    short: (date, withYear) => `${WEEKDAYS[dateParts(date).weekday].slice(0, 3)}, ${dayMonth(date, withYear)}`,
    /** "Saturday, 12 December", "Saturday, 12 December 2026" */
    long: (date, withYear) => {
      const { y, m, d, weekday } = dateParts(date);
      return `${WEEKDAYS[weekday]}, ${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
    },
    /** "Sat, 12 December" */
    underTitle: (date) => en.dates.long(date).replace(/^(...).*?,/, "$1,"),
    numeric: (date) => date.split("-").reverse().join("/"),
    /** "December 2026" */
    month: (date) => {
      const { y, m } = dateParts(date);
      return `${MONTHS[m - 1]} ${y}`;
    },
    /** "Dec 2026" */
    shortMonth: (date) => {
      const { y, m } = dateParts(date);
      return `${MONTHS[m - 1].slice(0, 3)} ${y}`;
    },
    monthName: (m) => MONTHS[m - 1],
    /** "7 – 13 December 2026", "30 November – 6 December 2026" */
    range: (from, to) => {
      const [a, b] = [dateParts(from), dateParts(to)];
      return `${a.d}${a.m === b.m ? "" : ` ${MONTHS[a.m - 1]}`} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
    },
    days,
    dayWord: word("day"),
    previousMonth: "Previous month",
    nextMonth: "Next month",
  },

  time: {
    minutes,
    minuteWord: () => "min",
    /** "1 h 5 min", "2 h", "50 min" */
    long: (n) => {
      const [h, m] = [Math.floor(n / 60), n % 60];
      return h ? `${h} h${m ? ` ${m} min` : ""}` : minutes(n);
    },
    /** "1h 5m", "2h", "50m" */
    short: (n) => [n >= 60 && `${Math.floor(n / 60)}h`, (n < 60 || n % 60 > 0) && `${n % 60}m`].filter(Boolean).join(" "),
    shortMinutes: (n) => `${n}m`,
    shortHours: (h) => `${h}h`,
    hour: "Hour",
    minute: "Minute",
    typed: (label) => `${label}, hour and minute`,
  },

  messages: {
    MSG01: "Couldn’t sign you in. Please try again.",
    MSG02: { task: "Please give the task a name", habit: "Please give the habit a name", label: "Please give the label a name" },
    MSG03: "The end has to be after the start",
    MSG04: "You need to be online to save",
    MSG05: (time, day) => `You’re offline${time ? `. Last updated ${day ? `on ${day} ` : ""}at ${time}` : ""}`,
    MSG06: { question: "Delete repeating task", once: "Only this one", series: "The whole series" },
    MSG07: { deleted: "Deleted", undo: "Undo" },
    MSG08: {
      now: (name) => `Time for: ${name}`,
      soon: (task) => `Coming up: ${task}`,
      today: (task) => `Today: ${task}`,
      tomorrow: (task) => `Tomorrow: ${task}`,
      at: (time) => `At ${time}`,
      allDay: "All day",
      streak: (n) => `${n}-day streak`,
      private: {
        at: (time) => `You have a task at ${time}`,
        today: "You have a task today",
        tomorrow: "You have a task tomorrow",
        tomorrowAt: (time) => `You have a task tomorrow at ${time}`,
      },
    },
    MSG09: "Focus time is over",
    MSG10: "Your break is over",
    MSG11: "Time’s up. Start a short or a long break?",
    MSG12: "Nothing found",
    MSG13: { question: "Delete this habit for good?", warning: "This can’t be undone" },
    MSG14: (n) => `Delete ${counted("completed task")(n)}? This can’t be undone.`,
    MSG15: (label) => `Delete the label ${label}?`,
    MSG16: "Couldn’t turn on notifications. On an iPhone, add the app to your home screen, then try again.",
    MSG17: (file) => `The file ${file} is ready`,
    MSG18: "You can only look at your partner’s data",
    MSG19: "A session lasts from 1 to 180 minutes",
    MSG20: "No tasks yet",
    MSG21: "You need to be online to change this",
    MSG22: "Invite code copied",
    MSG23: (name) => `You and ${name} are now a pair`,
    MSG24: "This code is wrong or has expired",
    MSG25: "One of you is already paired with someone else",
    MSG26: "Too many wrong codes. Try again in 15 minutes.",
    MSG27: (name) => `Unpair from ${name}? You’ll no longer see each other’s data.`,
  },

  reminders: {
    turnedOn: { title: "Notifications are on", body: `${APP_NAME} will remind you on this device` },

    title: "Notifications",
    device: "Get them on this device",
    words: `Upcoming tasks, habits, and when time is up. Even while ${APP_NAME} is closed.`,
    iphone: { words: `An iPhone only gets notifications when ${APP_NAME} is opened from the home screen`, end: "Then come back here to turn them on" },
    phone: {
      words: `Your phone is blocking notifications from ${APP_NAME}`,
      open: (
        <>
          Open the <b>Settings</b> of your phone
        </>
      ),
      choose: (
        <>
          Choose <b>Notifications</b>, then <b>{SHORT_NAME}</b>
        </>
      ),
      allow: (
        <>
          Turn on <b>Allow Notifications</b>
        </>
      ),
      end: "Then come back here to turn them on",
    },
    browser: {
      words: `Your browser is blocking notifications from ${APP_NAME}`,
      open: "Press the icon to the left of the page’s address",
      allow: (
        <>
          Turn on <b>Notifications</b>
        </>
      ),
      end: "Then come back here to turn them on",
    },
    impossible: "This browser can’t show notifications",

    off: "Notifications are off on this device",
    turnOn: "Turn on",
  },

  palettes: { snowy: "Snowy night", knit: "Jumper", yule: "Christmas", newyear: "New Year", olive: "Olive", jungle: "Jungle", diner: "Diner" },

  colors: {
    snowy: { "accent-2": "Yellow", accent: "Red", ink: "Pine green", ...COLORS },
    knit: { "accent-2": "Yellow", accent: "Pine green", ink: "Wine red", ...COLORS },
    yule: { "accent-2": "Coral", accent: "Yellow", ink: "Cream", ...COLORS },
    newyear: { "accent-2": "Yellow", accent: "Blossom pink", ink: "Night blue", ...COLORS },
  },

  fields: {
    color: "Colour",
    findIn: (label) => `Search in ${label}`,
    find: "Search",
    noOption: "Nothing found",
  },

  couple: {
    me: "Me",
    mine: "Mine",
    theirs: of,
    whose: "Whose data to look at",
    readOnly: "View only · times are in your time zone",
    readOnlyDays: (name) => `View only · days are in ${of(name)} time zone`,
    privateTask: "Private task",
    dayOf: (name) => `${of(name)} day`,
    whatNow: (name) => `What ${name} is doing`,
    noSession: (name) => `No timer from ${name} right now`,
    sessionFailed: "Couldn’t load the running session",
    sessionsDone: (n, time) => `${sessions(n)} done · ${time}`,
    firstSession: "First session today",
    noFocusToday: "No focus sessions yet today",
    today: "Your day, side by side",
    noTimes: "No tasks with a time yet",
    andMore: (n) => `and ${n} more`,
    habitsToday: "Habits today",
    habitsDone: "done",
    inviteTitle: "Pair up with your partner",
    inviteWords: "To see each other’s day",
  },

  calendar: {
    look: "View",
    views: { month: "Month", week: "Week", days: "3 days" },
    previous: { month: "Previous month", week: "Previous week", days: "Previous 3 days" },
    next: { month: "Next month", week: "Next week", days: "Next 3 days" },
    failed: "Couldn’t load the calendar",
    smallMonth: "Small calendar of the month",
    byHour: "Hour by hour",
    allDay: "All day",
    pickedDay: "Tasks on the chosen day",
    addToDay: "Add a task on this day",
    dayWith: (day, n) => `${day}, ${n ? tasks(n) : "no tasks"}`,
    more: (n) => `+${n} more`,
  },

  tasks: {
    add: "Add task",
    edit: "Edit task",
    details: "Task details",
    failed: "Couldn’t load the tasks",
    gone: "This task no longer exists",
    notLoaded: "This task could not be loaded",
    toToday: "Back to Today",
    count: tasks,
    taskWord: word("task"),
    afterTaskWord: "today",
    groups: { overdue: "Overdue", today: "Today", upcoming: "Upcoming" },
    progress: "Progress today",
    noneToday: "No tasks today yet",
    noneWithLabel: "No tasks with this label today",
    byLabel: "Filter by label",
    allLabels: "All",
    sort: "Sort",
    order: "Order",
    sorts: { time: "By time", priority: "By priority" },

    allDay: "All day",
    due: (day) => `Due ${day}`,
    done: "Done",
    check: "Mark as done",
    uncheck: "Mark as not done",
    checkOf: (title) => `Mark as done: ${title}`,
    uncheckOf: (title) => `Mark as not done: ${title}`,
    deleteOf: (title) => `Delete ${title}`,
    timerFor: (title) => `Timer for ${title}`,
    spoken: (title, when, isDone) => `${title}, ${when}${isDone ? ", done" : ""}`,

    priority: "Priority",
    priorities: { high: "High", medium: "Medium", low: "Low" },
    label: "Label",
    noLabel: "None",
    lead: "Reminder",
    leads: {
      none: "No reminder",
      0: "At the start",
      5: "5 min before",
      15: "15 min before",
      30: "30 min before",
      60: "1 hour before",
      1440: "1 day before",
    },
    remindedBefore: (lead) => `Reminder ${lead}`,
    remindedAtStart: "Reminder at the start",
    remindedOnDay: (time) => (time ? `On the day, ${time}` : "On the day"),
    remindedDayBefore: (time) => (time ? `1 day before, ${time}` : "1 day before"),
    repeat: "Repeat",
    repeats: { none: "Never", daily: "Daily", weekly: "Weekly", monthly: "Monthly" },
    until: (day) => `until ${day}`,
    times: counted("time"),
    private: "Private",
    on: "On",
    off: "Off",
    privateHint: "Your partner won’t see this task",
    notes: "Notes",
    subtasks: "Subtasks",
    subtasksDone: (done, total) => `Subtasks ${done}/${total}`,
    timeFocused: "Time focused",
    focused: "Time focused",
    focusedOnThis: "Time focused on this task",

    form: {
      name: "Task name *",
      addNotes: "Add notes",
      date: "Date",
      time: "Time",
      start: "Start",
      end: "End",
      repeatEnds: "Ends",
      repeatEnd: "End of the series",
      ends: { never: "Never", date: "On a date", count: "After…" },
      lastDay: "Last day of the series",
      times: "How many times",
      timeWord: word("time"),
      editRepeating: "Edit repeating task",
      endTooEarly: (day) => `The last day can’t be before ${day}`,
      wrongValue: "This isn’t a valid value",
      wrongValues: "Something here isn’t valid. Please check it again.",
      subtask: (n, isDone) => `Subtask ${n}${isDone ? ", done" : ""}`,
      subtaskName: "Subtask name",
      addSubtask: "Add subtask",
      removeSubtask: (n) => `Remove subtask ${n}`,
    },

    search: {
      title: "Search",
      field: "Search tasks",
      filter: "Filter",
      open: "Not done",
      results: "Results",
      count: counted("result"),
      searching: "Searching…",
      failed: "The search didn’t work, try again later",
      how: "Accents don’t matter: “cafe” finds “Café”, too. Titles, notes, labels and subtasks are searched.",
      recent: "Recent searches",
      forget: (words) => `Remove “${words}” from the recent searches`,
    },
  },

  habits: {
    add: "Add habit",
    edit: "Edit habit",
    details: "Habit details",
    failed: "Couldn’t load the habits",
    gone: "This habit no longer exists",
    none: "No habits yet",
    moreOptions: "More options",
    archive: "Archive",
    archived: "Archived",
    archivedNote: "Archived · restore it to go on",
    restore: "Restore",
    restoreOf: (name) => `Restore ${name}`,
    deleteForever: "Delete for good",
    deleteForeverOf: (name) => `Delete ${name} for good`,

    sumOfToday: (shown) => <>{shown} done today</>,
    done: "Done",
    doneToday: "Done today",
    openToday: "Not done yet today",
    offToday: "Day off today",
    today: "Today",
    todaySoFar: "today",
    startsOn: (day) => `Starts ${day}`,
    startedOn: (day) => `Started ${day}`,
    oneMore: "One more",
    oneLess: "One less",
    undoLast: "Done, undo the last one",

    streak: "Streak",
    noStreak: "No streak yet",
    longest: (n, shown) => (
      <>
        Longest {shown} {word("day")(n)}
      </>
    ),
    doneOfDays: (n, of) => `Done on ${n} of the last ${of} days`,
    currentStreak: "Current streak",
    longestStreak: "Longest",
    rate: "Completed",
    fourWeeks: "Last 4 weeks",
    weeks: ["3 weeks ago", "2 weeks ago", "Last week", "This week"],
    month: "Calendar of the habit",
    fillIn: "Tap a day in the past to fill it in",

    form: {
      name: "Habit name *",
      icon: "Icon",
      icons: {
        droplet: "Drop of water",
        book: "Book",
        moon: "Moon",
        sparkle: "Sparkle",
        flame: "Flame",
        cup: "Cup of coffee",
        sun: "Sun",
        timer: "Clock",
        history: "Note",
        habits: "Seedling",
        check: "Tick",
        calendar: "Calendar",
        reading: "Reading",
        code: "Code",
      },
      weekdays: "Repeat on",
      target: "Goal per day",
      unit: "Unit",
      reminder: "Reminder",
      noReminder: "No reminder",
      startDate: "Start date",
    },
  },

  timer: {
    modes: { countdown: "Timer", stopwatch: "Stopwatch" },
    mode: "Way of counting",
    failed: "Couldn’t load the timer. Check your connection and try again.",
    types: { focus: "Pomodoro", short_break: "Short break", long_break: "Long break", custom: "Custom" },
    type: "Kind of session",
    length: "Minutes",
    position: (n, of) => `Session ${n}/${of}`,
    start: "Start",
    pause: "Pause",
    resume: "Resume",
    stop: "Stop",
    musicOn: "Music: on",
    musicOff: "Music: off",
    volume: "Music volume",
    task: "Focusing on",
    noTask: "No task",

    running: "Running session",
    focusing: "Focusing",
    paused: "Paused",
    pausedShort: "Paused",
    isFocusing: "is focusing",
    isPaused: "has paused",
    focusingUntil: (time) => `Focusing until ${time}`,
    doneAt: (time) => `ends at ${time}`,
    left: (shown) => <>{shown} left</>,
    leftOf: (state, left) => `${state}, ${left} left`,
    leftOfLink: (state, left) => `${state}, ${left} left. Go to Timer`,

    over: "Time’s up",
    later: "Later",
    next: {
      short_break: { said: "You’ve finished a focus session. Start a short break?", action: "Start short break" },
      long_break: { said: `You’ve finished ${CYCLE} focus sessions. Start a long break?`, action: "Start long break" },
      focus: { said: "Your break is over. Start a focus session?", action: "Start Pomodoro" },
    },

    together: {
      start: "Focus together",
      join: "Join in",
      ask: "Invite along",
      first: "Start now",
      cancel: "Cancel invite",
      leave: "Leave",

      waiting: (name) => `Waiting for ${name}`,
      begins: "Starting together",
      focusWith: (name) => `Focusing with ${name}`,
      restWith: (name) => `Resting with ${name}`,
      pausedBy: (name) => `Paused by ${name}`,
      pausedByMe: "Paused by you",

      myTask: "Your task",
      taskOf: (name) => `${of(name)} task`,
      openUntil: (time) => `Invite open until ${time}`,
      until: (time) => `Until ${time}`,
      focusing: (name) => `${name} is focusing`,
      waitsForYou: (name) => `${name} is waiting for you`,
      see: "View invite",

      asksYou: (name) => `${name} invites you to focus together`,
      joinTitle: (name) => `Focus together with ${name}`,
      enter: "Join",
      stopsOwn: "Your own session will stop and won’t count",

      leaveTitle: "Leave this session?",
      leaveSaid: (name) => `${name} will keep going. This session won’t count towards your focus time.`,
      stay: "Stay",

      over: (time) => `You two have just focused together for ${time}`,
      restOver: "Your break together is over",
      next: { short_break: "Short break together", long_break: "Long break together", focus: "Keep focusing together" },

      news: {
        cancelled: (name) => `${name} cancelled the invite`,
        declined: (name) => `${name} will join another time`,
        missed: (name) => `${name} hasn’t answered your invite`,
        expired: (name) => `${of(name)} invite has expired`,
        joined: (name) => `${name} has joined you`,
        paused: (name) => `${name} paused the session`,
        resumed: (name) => `${name} resumed the session`,
        left: (name) => `${name} left the session`,
        next: (name) => `${name} started the next one for you both`,
      },
    },

    lap: "Lap",
    laps: "Laps",
    lapCount: counted("lap"),
    lapNumber: (n) => `Lap ${n}`,
    slowest: "slowest",
    fastest: "fastest",
    noLaps: "No laps yet",

    sessions,
    sessionsOfToday: "Sessions today",
    allOfToday: "Sessions today",
    list: "Sessions",
    noneToday: "No sessions yet today",
    withoutTask: "(No task)",
    statsOfToday: "Stats for today",
    byTask: "Time by task",
    focusTime: "focused",
    focusTimeToday: "focused today",
    average: (n) => `avg ${n}m per session`,
    sessionOf: (name) => `${of(name)} session`,
  },

  history: {
    title: "Focus history",
    failed: "Couldn’t load the history",
    by: "Show by",
    periods: { day: "Day", week: "Week", month: "Month" },
    current: { day: "Today", week: "This week", month: "This month" },
    last: { day: "Yesterday", week: "Last week", month: "Last month" },
    earlier: "Earlier",
    later: "Later",
    noneYet: (unit) => `No focus sessions yet ${unit === "day" ? "today" : `this ${unit}`}`,
    none: "No focus sessions",
    toLatest: (unit) => `Go to the last ${unit} with sessions`,
    moreTasks: (n) => `Show ${counted("more task")(n)}`,
    together: (n) => `Repeats · ${days(n)} combined`,
    repeats: { daily: "Repeats daily", weekly: "Repeats weekly", monthly: "Repeats monthly" },
    share: (percent, unit) => `${percent}% of the time that ${unit}`,
    openTask: "Open this task",
    editSession: (time) => `Edit the session at ${time}`,
    deleteSession: "Delete session",
    changeTask: "Change task",
    addTask: "Add a task",
    changeTaskTitle: "Change the task of this session",
    addTaskTitle: "Add a task to this session",
    tasksOf: (day) => `Tasks on ${day}`,
    otherTasks: "Other tasks",
  },

  stats: {
    failed: "Couldn’t load the stats",
    compare: "Both",
    compareWith: "side by side",
    compareBoth: "Compare the two of you",
    span: "Time span",
    periods: { "7d": "7 days", month: "Month", year: "Year" },
    custom: "Custom",
    chooseDays: "Choose the days",

    completed: "Tasks completed",
    noneCompleted: "No tasks completed",
    focus: "Focus",
    noFocus: "No focus sessions",
    onTime: "On time",
    average: "Average",
    perDay: "per day",
    perMonth: "per month",
    perDayShort: "/day",
    perMonthShort: "/month",
    past: { "7d": "Last 7 days", month: "Last 30 days", year: "Last 12 months" },
    nothingIn: (nothing, past) => `${nothing} in the ${past.toLowerCase()}`,
    nothingOn: (nothing, day) => `${nothing} on ${day}`,
    nothingBetween: (nothing, from, to) => `${nothing} from ${from} to ${to}`,
    before: { "7d": "previous 7 days", month: "previous 30 days", year: "previous year" },
    daysBefore: (n) => (n === 1 ? "previous day" : `previous ${n} days`),
    same: (before) => `Same as ${before}`,
    changed: (change, before) => `${change} vs ${before}`,
    whole: { "7d": "all 7 days", month: "all 30 days", year: "all 12 months" },
    wholeDays: (n) => (n === 1 ? "whole day" : `${n > 999 ? "" : "all "}${n} days`),

    nothing: "None",
    nothingSpoken: "none",
    onTimeCount: (n) => `${n} on time`,
    onTimeAndLate: (onTime, late) => `${onTime} on time, ${late} late`,
    onTimeOf: (onTime, total) => `${onTime}/${tasks(total)}`,
    sessions: "Focus sessions",
    averageShort: (n) => `Avg ${n}m`,
    chart: (measure, unit, name) => `${name ? `${of(name)} ${measure.toLowerCase()}` : measure}, by ${unit}`,

    byLabel: "By label",
    otherLabels: counted("other label"),
    withoutLabel: "No label",
    unpress: "Deselect the bar",
    best: { day: "Best day", week: "Best week", month: "Best month" },
    focusTime: "focused",
    shareOf: (percent, unit) => `${percent}% of the ${unit}`,
    late: (n) => `${days(n)} late`,
    doneAt: (time) => <>done at {time}</>,
    inProgress: "In progress",
    listFailed: "Couldn’t load the list",
    noTasksLeft: "No tasks left",
    noSessionsLeft: "No sessions left",

    streaks: "Streaks",
    streaksOf: (name) => `Streaks: ${name}`,
    inARow: "in a row",
    withTasksDone: "with tasks done",
    allHabits: (n) => `Show all ${n} habits`,

    range: {
      from: "From",
      to: "To",
      previous: { days: "Previous month", months: "Previous year", years: "Previous 12 years" },
      next: { days: "Next month", months: "Next year", years: "Next 12 years" },
      monthsOf: (year) => `Months of ${year}`,
      years: (from, to) => `Years ${from} – ${to}`,
      chooseMonth: (month) => `Choose a month, now ${month}`,
      chooseYear: (year) => `Choose a year, now ${year}`,
      show: "Show",
      bars: (unit) => `each bar is 1 ${unit}`,
      most: (years) => `${years} years at most`,
    },
  },

  account: {
    open: "Open the account menu",
    title: "Account",
    changePhoto: "Change your photo",
    music: "Music",
    songs,
    allSettings: "All settings",
    ctrl: "Ctrl",
    signOut: "Sign out",
  },

  settings: {
    title: "Settings",
    close: "Close settings",
    sections: { account: "Account", pairing: "Partner", general: "General", reminders: "Reminders", timer: "Timer", labels: "Labels", data: "Data" },
    list: "Parts of the settings",
    find: "Search settings",
    failed: "Couldn’t load the settings. Check your connection and open them again.",
    hints: {
      account: "Your photo, sign out",
      pairedWith: (name) => `Paired with ${name}`,
      notPaired: "Not paired yet",
      general: "Theme, date and time",
      timer: "Lengths, music, bell",
      labels: counted("label"),
      data: "Export, clean up",
    },
    alsoFoundBy: {
      photo: "avatar picture image",
      signOut: "log out logout leave",
      nickname: "name",
      shareTimer: "timer focus",
      palette: "theme colours colors christmas noel",
      snow: "christmas noel snowflakes effect",
      fireworks: "new year peach blossom petals effect",
      language: vi.settings.alsoFoundBy.language,
      reminders: "notifications",
      music: "songs",
      songs: "music songs",
      export: "json csv file download",
    },

    profile: "Profile",
    photo: "Your photo",
    photoSeen: (name) => `${name ?? "Your partner"} sees this photo too`,
    changePhoto: "Change photo",
    signedInWith: "Signed in with Google",

    partner: "Your partner",
    pairedSince: (day) => `paired since ${day}`,
    nickname: "Nickname",
    nicknameSeen: (nickname) => `${nickname ?? "None yet"} · only you see it`,
    setNickname: "Set",
    timeZoneOf: (name) => `${of(name)} time zone`,
    sharing: "Sharing",
    shareTimer: "Share my running timer",
    shareTimerWords: (name) => `${name} sees the clock and the name of the task. Private tasks stay unnamed.`,
    unpair: "Unpair",
    unpairTitle: "Stop seeing each other’s data",
    unpairWords: "You each keep your own data",

    invite: "Invite your partner",
    code: "Your invite code",
    codeTime: (h, m) => `Works once · expires in ${h} h ${m} min`,
    codeOver: "This code has expired, make a new one",
    copyCode: "Copy code",
    copyFailed: "Couldn’t copy it. Press and hold the code to copy it.",
    newCode: "New code",
    haveCode: "Do you have your partner’s code?",
    enterCode: "Enter an invite code",
    enterCodeWords: "The 6 characters that your partner sent you",
    enterCodeButton: "Enter code",

    look: "Appearance",
    palette: "Theme",
    paletteWords: "Used on all your devices",
    snow: "Snowfall",
    snowWords: "The more you finish, the heavier it snows",
    fireworks: "Fireworks",
    fireworksWords: "The more you finish, the brighter they get",
    language: "Language",
    languageWords: (name) => `${name ?? "Your partner"} keeps their own language`,
    dateAndTime: "Date and time",
    weekStart: "Week starts on",
    weekStarts: { 1: "Monday", 7: "Sunday" },
    weekStartWords: "For Calendar and the weekly history",
    timeZone: "Time zone",
    timeZoneWords: (name) => `${name ? of(name) : "Your partner’s"} times are shown in it too`,

    taskReminders: "Task reminders",
    lead: "Usual reminder",
    leadWords: "For new tasks with a time",
    allDayReminder: "Reminder for all-day tasks",
    allDayReminderWords: "For tasks without a time",

    sessions: "Sessions",
    lengths: "Lengths",
    lengthsNow: (focus, short, long) => `Pomodoro ${focus} · Breaks ${short} and ${long} min`,
    autoStart: "Start the next session by itself",
    autoStartWords: "Goes on to the break without asking",
    sound: "Sound",
    music: "Music while focusing",
    musicWords: "Not played during breaks",
    songs: "Songs to play",
    songsNow: (n) => `${songs(n)}, in random order`,
    chooseSongs: "Choose songs",
    bell: "Bell",
    bells: { single: "One chime", two_notes: "Two notes", wind_chime: "Wind chime", off: "No bell" },
    bellNow: (bell) => `${bell} · after sessions and breaks`,
    bellOff: "Off",

    labels: "Your labels",
    addLabel: "Add label",
    editLabel: "Edit label",
    editLabelOf: (name) => `Edit the label ${name}`,
    ownLabels: (name) => `${name ?? "Your partner"} has their own labels`,

    backup: "Backup",
    export: "Export your data",
    exportWords: "Download your tasks, habits and focus sessions",
    exportButton: "Export",
    cleanUp: "Clean up",
    deleteDone: "Delete completed tasks",
    deleteDoneWords: "This can’t be undone",
    deleteDoneNow: (n) => `${tasks(n)} · this can’t be undone`,

    popups: {
      exportWords: (name) => `With your private tasks, without ${of(name)} data`,
      format: "Format",
      formats: { json: "One complete file", csv: "One file per table, in a .zip" },
      download: "Download",
      deleteDone: (n) => `Delete ${counted("completed task")(n)}?`,
      deleteDoneWords: "This can’t be undone. The stats of past days change with it.",
      deleteDoneButton: (n) => `Delete ${tasks(n)}`,

      labelName: "Label name",
      labelTaken: "You already have a label with this name",
      deleteLabel: "Delete label",
      deleteLabelWords: "The tasks with this label will no longer have one",

      nicknameOf: (name) => `Nickname for ${name}`,
      nicknameWords: (name) => `Only you see it, instead of ${name} all over the app`,
      nicknameEmpty: (name) => `Leave it empty to see ${name}`,
      theirCode: "Your partner’s code",
      enterCode: "Enter your partner’s code",
      enterCodeWords: "Capital or small letters, both are fine",
      pair: "Pair up",
      pairWith: (name) => `Pair up with ${name}?`,
      pairWords: "You’ll see each other’s data, except private tasks. You can unpair at any time.",
      unpairFrom: (name) => `Unpair from ${name}?`,
      unpairWords: "You’ll no longer see each other’s data. You each keep your own.",

      photoTypes: "JPG, PNG or WebP, up to 5 MB",
      choosePhoto: "Choose a photo",
      chooseOther: "Choose another",
      placePhoto: "Place the photo",
      placePhotoWords: "Drag the photo to choose what the circle shows",
      shownPart: "What the circle shows",
      zoom: "Zoom in",

      lengths: "Session lengths",
      lengthsWords: "Each from 1 to 180 minutes",
      less: "Less",
      more: "More",
      songsWords: "Only the ticked songs are played, in random order",
      songSources: "Where the music is from, and its licences",
      stopSong: (title) => `Stop ${title}`,
      trySong: (title) => `Listen to ${title}`,
      playSong: (title) => `Play ${title}`,
      bellWords: "Rings once when a session ends and when a break ends",
      tryBell: (bell) => `Listen to ${bell}`,
    },
  },

  problem: {
    screen: { title: ["Sorry,", "this screen broke"], more: ["The fault has been reported, so it can be fixed.", "Everything you saved is still there."] },
    data: { title: ["Couldn’t get the data"], more: ["Our server is having trouble. It isn’t your device.", "Nothing you saved is lost."] },
    address: { title: ["There is no such page"], more: ["The address may be mistyped, or the page has moved"] },
    retry: "Try again",
    toStart: "To the start page",
  },

  landing: {
    logo: `${APP_NAME} logo`,
    signIn: "Sign in with Google",
    firstTime: "Signing in for the first time creates your account",

    hero: {
      title: ["Your to-dos,", "side by side"],
      letter:
        "Dear friends, here’s a little app I’ve been tinkering with this Christmas. Use it with the one you love for a chill, romantic work date. Not into that? Use it on your own, or bring your best friend instead.",
      enjoy: "Enjoy",
    },

    guide: {
      dots: "three dots side by side",
      dotsUpright: "three dots one above the other",
      title: "Add it to your home screen",
      words: "Opens like an app, no address to\u00a0type",
      install: `Install ${SHORT_NAME}`,
      iphone: {
        share: (dots) => (
          <>
            Tap {dots} and choose <b>Share</b>
          </>
        ),
        shareOr: "Older iPhones: tap\u00a0Share",
        add: (
          <>
            Scroll down and choose <b>Add to Home&nbsp;Screen</b>
          </>
        ),
        confirm: (
          <>
            Tap <b>Add</b>, open the new icon and sign&nbsp;in
          </>
        ),
        confirmKey: "Add",
      },
      android: {
        menu: (dots) => <>Tap {dots} at the top right</>,
        add: (
          <>
            Choose <b>Install and create shortcut</b>
          </>
        ),
        addOr: "Or: Add to Home\u00a0screen",
        confirm: (
          <>
            Tap <b>Install</b>
          </>
        ),
        confirmKey: "Install",
      },
      outside: {
        title: (browser) => `Open it in ${browser} to sign in`,
        words: "Google doesn’t allow signing in inside apps like Zalo or Messenger",
        menu: (dots, dotsUpright) => (
          <>
            Tap {dots} or {dotsUpright} in the corner
          </>
        ),
        open: (
          <>
            Choose <b>open in browser</b>
          </>
        ),
        openOr: (browser) => `Or: Open in ${browser}`,
        copyHint: (browser) => `Can’t find it? Copy the address and paste it into ${browser}.`,
        copy: "Copy",
        copied: "Address copied",
        copyFailed: (address) => <>Couldn’t copy it. Press and hold the address to copy it: {address}</>,
      },
    },

    days: {
      title: "See each other’s day",
      wordsPhone:
        `${APP_NAME} is a to-do list for exactly two people. Minh’s tasks show up on Xiao Baoo’s phone, to look at but not to change, in Xiao Baoo’s own time zone.`,
      words: "Minh’s tasks show up on Xiao Baoo’s phone, to look at but not to change. In two time zones, each phone shows its own time.",
      try: (side) => <>Planning a surprise? Turn on Private. Try turning it off and look at Xiao Baoo’s phone {side("below", "beside it")}.</>,
      devices: ["Minh’s phone", "Xiao Baoo’s phone, in Hangzhou"],
    },
    focus: {
      title: "Know when to text",
      words: "Xiao Baoo starts a timer to write a report, and your phone shows the clock and what Xiao Baoo is working on. Text once it’s over.",
      music: "There is music without words while you focus, and a soft bell when the time is up",
    },
    streaks: {
      title: "Keep the fire going",
      words: "Every habit has a flame. The longer the streak, the stronger it burns.",
      flames: "The flame after 3, 12 and 40 days",
    },
    week: {
      title: "Who did more this week?",
      words: "Turn on “Both” to see what you each finished every day, side by side",
    },
    end: {
      title: "Two people, one code",
      you: "You",
      partner: "Your partner",
      steps: [
        { title: "Sign in with Google", words: "The first time creates your account" },
        { title: "Send the code to your partner", words: "It has 6 characters and works for 24 hours" },
        { title: "Your partner enters it", words: "You are a pair, and see each other’s day" },
      ],
    },

    samples: {
      tasksToday: (count) => `${count} tasks today`,
      meeting: "Morning stand-up",
      report: "Send weekly report",
      gym: "Gym",
      reading: "Read for 30 minutes",
      market: "Shop for dinner",
      run: "Run 5 km",
      exam: "Study for finals",
      gift: "Buy Xiao Baoo a present",
      study: "Study",
      habit: "Reading",
      pages: "pages",
    },
  },
};
