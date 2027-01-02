import { APP_NAME, SHORT_NAME } from "@/constants/app";
import { dateParts } from "@/lib/calendar";
import { CYCLE } from "@/lib/timer";
import { vi, type Texts } from "./vi";

/* Every text of the app in German, with "du". A session is a "Phase", a streak a "Streak", a habit a "Routine". */

/** A word after a number: "Aufgabe" after 1, "Aufgaben" after any other. */
const word = (one: string, more: string) => (n: number) => (n === 1 ? one : more);

const counted =
  (one: string, more: string) =>
  (n: number): string =>
    `${n} ${n === 1 ? one : more}`;

const tasks = counted("Aufgabe", "Aufgaben");
const doneTasks = counted("erledigte Aufgabe", "erledigte Aufgaben");
const sessions = counted("Phase", "Phasen");
const days = counted("Tag", "Tage");
const songs = counted("Song", "Songs");

const WEEKDAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const SHORT_WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const SHORT_MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];
const UNITS = { day: "Tag", week: "Woche", month: "Monat" };

function dayMonth(date: string, withYear = false): string {
  const { m, d } = dateParts(date);
  return `${d}.${m}.${withYear ? date.slice(2, 4) : ""}`;
}

const minutes = (n: number) => `${n} Min.`;

/** "Linhs", "Max’" */
const of = (name: string) => `${name}${/[sßxz]$/i.test(name) ? "’" : "s"}`;

/** Inside a sentence. */
const inside = (text: string) => text[0].toLowerCase() + text.slice(1);

const COLORS = { muted: "Blass", orange: "Orange", pink: "Pink", purple: "Lila", blue: "Blau", green: "Grün", brown: "Braun" };

export const de: Texts = {
  language: "de",

  app: {
    about: "Eine To-do-App für zwei",
  },

  common: {
    back: "Zurück",
    cancel: "Abbrechen",
    change: "Ändern",
    close: "Schließen",
    delete: "Löschen",
    done: "Fertig",
    edit: "Ändern",
    failed: "Da ist etwas schiefgegangen. Bitte versuch es noch einmal.",
    loading: "Lädt…",
    no: "Nein",
    save: "Speichern",
    today: "Heute",
  },

  nav: {
    tabs: "Tabs",
    tasks: "Heute",
    calendar: "Kalender",
    timer: "Timer",
    stats: "Statistik",
    habits: "Routinen",
  },

  dates: {
    weekdays: SHORT_WEEKDAYS,
    /** "10.12.", "10.12.26" */
    dayMonth,
    /** "Do., 10.12." */
    short: (date, withYear) => `${SHORT_WEEKDAYS[dateParts(date).weekday]}., ${dayMonth(date, withYear)}`,
    /** "Samstag, 12. Dezember", "Samstag, 12. Dezember 2026" */
    long: (date, withYear) => {
      const { y, m, d, weekday } = dateParts(date);
      return `${WEEKDAYS[weekday]}, ${d}. ${MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
    },
    /** "Sa., 12. Dezember" */
    underTitle: (date) => de.dates.long(date).replace(/^(..).*?,/, "$1.,"),
    /** "09.12.2026" */
    numeric: (date) => date.split("-").reverse().join("."),
    /** "Dezember 2026" */
    month: (date) => {
      const { y, m } = dateParts(date);
      return `${MONTHS[m - 1]} ${y}`;
    },
    /** "Dez. 2026" */
    shortMonth: (date) => {
      const { y, m } = dateParts(date);
      return `${SHORT_MONTHS[m - 1]} ${y}`;
    },
    monthName: (m) => MONTHS[m - 1],
    /** "7. – 13. Dezember 2026", "30. November – 6. Dezember 2026" */
    range: (from, to) => {
      const [a, b] = [dateParts(from), dateParts(to)];
      return `${a.d}.${a.m === b.m ? "" : ` ${MONTHS[a.m - 1]}`} – ${b.d}. ${MONTHS[b.m - 1]} ${b.y}`;
    },
    days,
    dayWord: word("Tag", "Tage"),
    previousMonth: "Voriger Monat",
    nextMonth: "Nächster Monat",
  },

  time: {
    minutes,
    minuteWord: () => "Min.",
    /** "1 Std. 5 Min.", "2 Std.", "50 Min." */
    long: (n) => {
      const [h, m] = [Math.floor(n / 60), n % 60];
      return h ? `${h} Std.${m ? ` ${m} Min.` : ""}` : minutes(n);
    },
    /** "1h 5m", "2h", "50m" */
    short: (n) => [n >= 60 && `${Math.floor(n / 60)}h`, (n < 60 || n % 60 > 0) && `${n % 60}m`].filter(Boolean).join(" "),
    shortMinutes: (n) => `${n}m`,
    shortHours: (h) => `${h}h`,
    hour: "Stunde",
    minute: "Minute",
    typed: (label) => `${label}, Stunde und Minute`,
  },

  messages: {
    MSG01: "Die Anmeldung hat nicht geklappt. Bitte versuch es noch einmal.",
    MSG02: { task: "Gib der Aufgabe bitte einen Namen", habit: "Gib der Routine bitte einen Namen", label: "Gib dem Label bitte einen Namen" },
    MSG03: "Das Ende muss nach dem Beginn liegen",
    MSG04: "Zum Speichern brauchst du Internet",
    MSG05: (time, day) => `Du bist offline${time ? `. Stand ${day ? `vom ${day},` : "von"} ${time} Uhr` : ""}`,
    MSG06: { question: "Wiederkehrende Aufgabe löschen", once: "Nur diese", series: "Die ganze Serie" },
    MSG07: { deleted: "Gelöscht", undo: "Rückgängig" },
    MSG08: {
      now: (name) => `Zeit für: ${name}`,
      soon: (task) => `Gleich: ${task}`,
      today: (task) => `Heute: ${task}`,
      tomorrow: (task) => `Morgen: ${task}`,
      at: (time) => `Um ${time} Uhr`,
      allDay: "Ganztägig",
      streak: (n) => `Streak: ${days(n)}`,
      private: {
        at: (time) => `Du hast um ${time} Uhr eine Aufgabe`,
        today: "Du hast heute eine Aufgabe",
        tomorrow: "Du hast morgen eine Aufgabe",
        tomorrowAt: (time) => `Du hast morgen um ${time} Uhr eine Aufgabe`,
      },
    },
    MSG09: "Die Fokuszeit ist um",
    MSG10: "Die Pause ist um",
    MSG11: "Die Zeit ist um. Kurze oder lange Pause starten?",
    MSG12: "Nichts gefunden",
    MSG13: { question: "Diese Routine endgültig löschen?", warning: "Das lässt sich nicht rückgängig machen" },
    MSG14: (n) => `${doneTasks(n)} löschen? Das lässt sich nicht rückgängig machen.`,
    MSG15: (label) => `Label ${label} löschen?`,
    MSG16: "Die Mitteilungen ließen sich nicht einschalten. Lege die App auf dem iPhone auf den Home-Bildschirm und versuch es noch einmal.",
    MSG17: (file) => `Die Datei ${file} ist fertig`,
    MSG18: "Die Daten deines Lieblingsmenschen kannst du nur ansehen",
    MSG19: "Eine Phase dauert 1 bis 180 Minuten",
    MSG20: "Noch keine Aufgaben",
    MSG21: "Zum Ändern brauchst du Internet",
    MSG22: "Einladungscode kopiert",
    MSG23: (name) => `Du und ${name} seid jetzt verbunden`,
    MSG24: "Der Code ist falsch oder abgelaufen",
    MSG25: "Eines der beiden Konten ist schon mit jemand anderem verbunden",
    MSG26: "Zu viele falsche Codes. Versuch es in 15 Minuten noch einmal.",
    MSG27: (name) => `Verbindung mit ${name} beenden? Ihr seht eure Daten dann nicht mehr gegenseitig.`,
  },

  reminders: {
    turnedOn: { title: "Mitteilungen sind an", body: `Die ${APP_NAME} erinnert dich auf diesem Gerät` },

    title: "Mitteilungen",
    device: "Auf diesem Gerät erhalten",
    words: `Anstehende Aufgaben, Routinen und wenn die Zeit um ist. Auch wenn die ${APP_NAME} geschlossen ist.`,
    iphone: {
      words: `Ein iPhone zeigt Mitteilungen nur, wenn die ${APP_NAME} vom Home-Bildschirm geöffnet wird`,
      end: "Komm danach hierher zurück und schalte sie ein",
    },
    phone: {
      words: `Dein Handy blockiert die Mitteilungen der ${APP_NAME}`,
      open: (
        <>
          Öffne die <b>Einstellungen</b> deines Handys
        </>
      ),
      choose: (
        <>
          Wähle <b>Mitteilungen</b> und dann <b>{SHORT_NAME}</b>
        </>
      ),
      allow: (
        <>
          Schalte <b>Mitteilungen erlauben</b> ein
        </>
      ),
      end: "Komm danach hierher zurück und schalte sie ein",
    },
    browser: {
      words: `Dein Browser blockiert die Mitteilungen der ${APP_NAME}`,
      open: "Drücke auf das Symbol links neben der Adresse der Seite",
      allow: (
        <>
          Schalte <b>Benachrichtigungen</b> ein
        </>
      ),
      end: "Komm danach hierher zurück und schalte sie ein",
    },
    impossible: "Dieser Browser kann keine Mitteilungen zeigen",

    off: "Auf diesem Gerät sind Mitteilungen aus",
    turnOn: "Einschalten",
  },

  palettes: { snowy: "Schneenacht", knit: "Strickpulli", yule: "Heiligabend", newyear: "Neujahr", olive: "Olive", jungle: "Dschungel", diner: "Diner" },

  colors: {
    snowy: { "accent-2": "Gelb", accent: "Rot", ink: "Tannengrün", ...COLORS },
    knit: { "accent-2": "Gelb", accent: "Tannengrün", ink: "Weinrot", ...COLORS },
    yule: { "accent-2": "Koralle", accent: "Gelb", ink: "Creme", ...COLORS },
    newyear: { "accent-2": "Gelb", accent: "Blütenrosa", ink: "Nachtblau", ...COLORS },
  },

  fields: {
    color: "Farbe",
    findIn: (label) => `In ${label} suchen`,
    find: "Suchen",
    noOption: "Nichts gefunden",
  },

  couple: {
    me: "Ich",
    mine: "Ich",
    /** "Linh": the switch says whose day it is, "Ich" or "Linh". */
    theirs: (name) => name,
    whose: "Wessen Daten",
    readOnly: "Nur ansehen · Zeiten in deiner Zeitzone",
    readOnlyDays: (name) => `Nur ansehen · Tage in ${of(name)} Zeitzone`,
    privateTask: "Private Aufgabe",
    dayOf: (name) => `${of(name)} Tag`,
    whatNow: (name) => `Was ${name} gerade macht`,
    noSession: (name) => `Kein Timer von ${name} zu sehen`,
    sessionFailed: "Die laufende Phase ließ sich nicht laden",
    sessionsDone: (n, time) => `${sessions(n)} geschafft · ${time}`,
    firstSession: "Die erste Phase heute",
    noFocusToday: "Heute noch keine Fokusphase",
    today: "Euer Tag, Seite an Seite",
    noTimes: "Noch keine Aufgaben mit Uhrzeit",
    andMore: (n) => `und ${n} mehr`,
    habitsToday: "Routinen heute",
    habitsDone: "geschafft",
    inviteTitle: "Mit dem Lieblingsmenschen verbinden",
    inviteWords: "Dann seht ihr gegenseitig euren Tag",
  },

  calendar: {
    look: "Ansicht",
    views: { month: "Monat", week: "Woche", days: "3 Tage" },
    previous: { month: "Voriger Monat", week: "Vorige Woche", days: "Vorige 3 Tage" },
    next: { month: "Nächster Monat", week: "Nächste Woche", days: "Nächste 3 Tage" },
    failed: "Der Kalender ließ sich nicht laden",
    smallMonth: "Kleiner Monatskalender",
    byHour: "Stunde für Stunde",
    allDay: "Ganz\u00adtägig",
    pickedDay: "Aufgaben am gewählten Tag",
    addToDay: "Aufgabe an diesem Tag",
    dayWith: (day, n) => `${day}, ${n ? tasks(n) : "keine Aufgaben"}`,
    more: (n) => `+${n} mehr`,
  },

  tasks: {
    add: "Neue Aufgabe",
    edit: "Aufgabe ändern",
    details: "Aufgabe im Detail",
    failed: "Die Aufgaben ließen sich nicht laden",
    gone: "Diese Aufgabe gibt es nicht mehr",
    notLoaded: "Diese Aufgabe konnte nicht geladen werden",
    toToday: "Zurück zu Heute",
    count: tasks,
    taskWord: word("Aufgabe", "Aufgaben"),
    afterTaskWord: "heute",
    groups: { overdue: "Überfällig", today: "Heute", upcoming: "Demnächst" },
    progress: "Fortschritt heute",
    noneToday: "Heute noch keine Aufgaben",
    noneWithLabel: "Heute keine Aufgaben mit diesem Label",
    byLabel: "Nach Label filtern",
    allLabels: "Alle",
    sort: "Sortieren",
    order: "Reihenfolge",
    sorts: { time: "Uhrzeit", priority: "Priorität" },

    allDay: "Ganztägig",
    due: (day) => `Fällig ${day}`,
    done: "Erledigt",
    check: "Als erledigt markieren",
    uncheck: "Als offen markieren",
    checkOf: (title) => `Als erledigt markieren: ${title}`,
    uncheckOf: (title) => `Als offen markieren: ${title}`,
    deleteOf: (title) => `${title} löschen`,
    timerFor: (title) => `Timer für ${title}`,
    spoken: (title, when, isDone) => `${title}, ${when}${isDone ? ", erledigt" : ""}`,

    priority: "Priorität",
    priorities: { high: "Hoch", medium: "Mittel", low: "Niedrig" },
    label: "Label",
    noLabel: "Keins",
    lead: "Erinnerung",
    leads: {
      none: "Keine Erinnerung",
      0: "Zu Beginn",
      5: "5 Min. vorher",
      15: "15 Min. vorher",
      30: "30 Min. vorher",
      60: "1 Std. vorher",
      1440: "1 Tag vorher",
    },
    remindedBefore: (lead) => `Erinnerung ${lead}`,
    remindedAtStart: "Erinnerung zu Beginn",
    remindedOnDay: (time) => (time ? `Am selben Tag, ${time}` : "Am selben Tag"),
    remindedDayBefore: (time) => (time ? `1 Tag vorher, ${time}` : "1 Tag vorher"),
    repeat: "Wiederholung",
    repeats: { none: "Nie", daily: "Täglich", weekly: "Wöchentlich", monthly: "Monatlich" },
    until: (day) => `bis ${day}`,
    times: (n) => `${n}-mal`,
    private: "Privat",
    on: "An",
    off: "Aus",
    privateHint: "Nur du siehst diese Aufgabe",
    notes: "Notizen",
    subtasks: "Teilaufgaben",
    subtasksDone: (done, total) => `Teilaufgaben ${done}/${total}`,
    timeFocused: "Fokuszeit",
    focused: "Fokuszeit",
    focusedOnThis: "Fokuszeit für diese Aufgabe",

    form: {
      name: "Name der Aufgabe *",
      addNotes: "Notizen hinzufügen",
      date: "Datum",
      time: "Uhrzeit",
      start: "Beginn",
      end: "Ende",
      repeatEnds: "Endet",
      repeatEnd: "Ende der Serie",
      ends: { never: "Nie", date: "An einem Tag", count: "Nach Anzahl" },
      lastDay: "Letzter Tag der Serie",
      times: "Wie oft",
      timeWord: () => "Mal",
      editRepeating: "Wiederkehrende Aufgabe ändern",
      endTooEarly: (day) => `Der letzte Tag darf nicht vor dem ${day} liegen`,
      wrongValue: "Dieser Wert passt nicht",
      wrongValues: "Hier passt etwas nicht. Bitte sieh noch einmal nach.",
      subtask: (n, isDone) => `Teilaufgabe ${n}${isDone ? ", erledigt" : ""}`,
      subtaskName: "Name der Teilaufgabe",
      addSubtask: "Neue Teilaufgabe",
      removeSubtask: (n) => `Teilaufgabe ${n} entfernen`,
    },

    search: {
      title: "Suche",
      field: "Aufgaben suchen",
      filter: "Filter",
      open: "Offen",
      results: "Treffer",
      count: (n) => `${n} Treffer`,
      searching: "Sucht…",
      failed: "Die Suche hat nicht geklappt, versuch es später noch einmal",
      how: "Akzente sind egal: „cafe“ findet auch „Café“. Gesucht wird in Titeln, Notizen, Labels und Teilaufgaben.",
      recent: "Zuletzt gesucht",
      forget: (words) => `„${words}“ aus den letzten Suchen entfernen`,
    },
  },

  habits: {
    add: "Neue Routine",
    edit: "Routine ändern",
    details: "Routine im Detail",
    failed: "Die Routinen ließen sich nicht laden",
    gone: "Diese Routine gibt es nicht mehr",
    none: "Noch keine Routinen",
    moreOptions: "Weitere Optionen",
    archive: "Archivieren",
    archived: "Archiviert",
    archivedNote: "Archiviert · zum Weitermachen zurückholen",
    restore: "Zurückholen",
    restoreOf: (name) => `${name} zurückholen`,
    deleteForever: "Endgültig löschen",
    deleteForeverOf: (name) => `${name} endgültig löschen`,

    sumOfToday: (shown) => <>{shown} heute geschafft</>,
    done: "Geschafft",
    doneToday: "Heute geschafft",
    openToday: "Heute noch offen",
    offToday: "Heute frei",
    today: "Heute",
    todaySoFar: "heute",
    startsOn: (day) => `Beginnt ${day}`,
    startedOn: (day) => `Seit ${day}`,
    oneMore: "Einmal mehr",
    oneLess: "Einmal weniger",
    undoLast: "Geschafft, das letzte Mal zurücknehmen",

    streak: "Streak",
    noStreak: "Noch keine Streak",
    longest: (n, shown) => (
      <>
        Rekord {shown} {word("Tag", "Tage")(n)}
      </>
    ),
    doneOfDays: (n, of) => `An ${n} der letzten ${of} Tage geschafft`,
    currentStreak: "Aktuelle Streak",
    longestStreak: "Rekord",
    rate: "Geschafft",
    fourWeeks: "Letzte 4 Wochen",
    weeks: ["Vor 3 Wochen", "Vor 2 Wochen", "Letzte Woche", "Diese Woche"],
    month: "Kalender der Routine",
    fillIn: "Tippe auf einen vergangenen Tag, um ihn nachzutragen",

    form: {
      name: "Name der Routine *",
      icon: "Symbol",
      icons: {
        droplet: "Wassertropfen",
        book: "Buch",
        moon: "Mond",
        sparkle: "Funkeln",
        flame: "Flamme",
        cup: "Kaffeetasse",
        sun: "Sonne",
        timer: "Uhr",
        history: "Notiz",
        habits: "Keimling",
        check: "Häkchen",
        calendar: "Kalender",
        reading: "Lesen",
        code: "Programmieren",
      },
      weekdays: "Wiederholen am",
      target: "Ziel pro Tag",
      unit: "Einheit",
      reminder: "Erinnerung",
      noReminder: "Keine",
      startDate: "Startdatum",
    },
  },

  timer: {
    modes: { countdown: "Timer", stopwatch: "Stoppuhr" },
    mode: "Zählweise",
    failed: "Der Timer ließ sich nicht laden. Prüfe deine Verbindung und versuch es noch einmal.",
    types: { focus: "Pomodoro", short_break: "Kurze Pause", long_break: "Lange Pause", custom: "Eigene" },
    type: "Art der Phase",
    length: "Minuten",
    position: (n, of) => `Phase ${n}/${of}`,
    start: "Start",
    pause: "Pause",
    resume: "Weiter",
    stop: "Stoppen",
    musicOn: "Musik: an",
    musicOff: "Musik: aus",
    volume: "Musiklautstärke",
    task: "Aufgabe im Fokus",
    noTask: "Ohne Aufgabe",

    running: "Laufende Phase",
    focusing: "Im Fokus",
    paused: "Pausiert",
    pausedShort: "Pausiert",
    isFocusing: "ist im Fokus",
    isPaused: "hat pausiert",
    focusingUntil: (time) => `Im Fokus bis ${time}`,
    doneAt: (time) => `bis ${time}`,
    left: (shown) => <>Noch {shown}</>,
    leftOf: (state, left) => `${state}, noch ${left}`,
    leftOfLink: (state, left) => `${state}, noch ${left}. Zum Timer`,

    over: "Die Zeit ist um",
    later: "Später",
    next: {
      short_break: { said: "Du hast eine Fokusphase geschafft. Kurze Pause starten?", action: "Kurze Pause starten" },
      long_break: { said: `Du hast ${CYCLE} Fokusphasen geschafft. Lange Pause starten?`, action: "Lange Pause starten" },
      focus: { said: "Deine Pause ist um. Fokusphase starten?", action: "Pomodoro starten" },
    },

    together: {
      start: "Zu zweit",
      join: "Mitmachen",
      ask: "Dazuholen",
      first: "Schon starten",
      cancel: "Zurückziehen",
      leave: "Verlassen",

      waiting: (name) => `Warten auf ${name}`,
      begins: "Gemeinsamer Start",
      focusWith: (name) => `Im Fokus mit ${name}`,
      restWith: (name) => `Pause mit ${name}`,
      pausedBy: (name) => `${name} hat pausiert`,
      pausedByMe: "Du hast pausiert",

      myTask: "Deine Aufgabe",
      taskOf: (name) => `${of(name)} Aufgabe`,
      openUntil: (time) => `Einladung bis ${time}`,
      until: (time) => `Bis ${time}`,
      focusing: (name) => `${name} ist im Fokus`,
      waitsForYou: (name) => `${name} wartet auf dich`,
      see: "Einladung ansehen",

      asksYou: (name) => `${name} lädt dich zu einer Fokusphase ein`,
      joinTitle: (name) => `Fokusphase mit ${name}`,
      enter: "Mitmachen",
      stopsOwn: "Deine eigene Phase wird gestoppt und zählt nicht",

      leaveTitle: "Diese Phase verlassen?",
      leaveSaid: (name) => `${name} macht weiter. Diese Phase zählt nicht zu deiner Fokuszeit.`,
      stay: "Bleiben",

      over: (time) => `Ihr wart gerade ${time} zusammen im Fokus`,
      restOver: "Eure gemeinsame Pause ist um",
      next: { short_break: "Kurze Pause zu zweit", long_break: "Lange Pause zu zweit", focus: "Zu zweit weiter" },

      news: {
        cancelled: (name) => `${name} hat die Einladung zurückgezogen`,
        declined: (name) => `${name} ist ein andermal dabei`,
        missed: (name) => `${name} hat noch nicht geantwortet`,
        expired: (name) => `${of(name)} Einladung ist abgelaufen`,
        joined: (name) => `${name} ist jetzt dabei`,
        paused: (name) => `${name} hat pausiert`,
        resumed: (name) => `${name} hat die Phase fortgesetzt`,
        left: (name) => `${name} hat die Phase verlassen`,
        next: (name) => `${name} hat für euch beide weitergemacht`,
      },
    },

    lap: "Runde",
    laps: "Runden",
    lapCount: counted("Runde", "Runden"),
    lapNumber: (n) => `Runde ${n}`,
    slowest: "langsamste",
    fastest: "schnellste",
    noLaps: "Noch keine Runden",

    sessions,
    sessionsOfToday: "Phasen heute",
    allOfToday: "Phasen heute",
    list: "Phasen",
    noneToday: "Heute noch keine Phasen",
    withoutTask: "(Ohne Aufgabe)",
    statsOfToday: "Statistik heute",
    byTask: "Zeit nach Aufgabe",
    focusTime: "Fokus",
    focusTimeToday: "Fokus heute",
    average: (n) => `Ø ${n}m pro Phase`,
    sessionOf: (name) => `${of(name)} Phase`,
  },

  history: {
    title: "Fokusverlauf",
    failed: "Der Verlauf ließ sich nicht laden",
    by: "Anzeigen nach",
    periods: UNITS,
    current: { day: "Heute", week: "Diese Woche", month: "Dieser Monat" },
    last: { day: "Gestern", week: "Letzte Woche", month: "Letzter Monat" },
    earlier: "Früher",
    later: "Später",
    noneYet: (unit) => `${{ day: "Heute", week: "Diese Woche", month: "Diesen Monat" }[unit]} noch keine Fokusphasen`,
    none: "Keine Fokusphasen",
    toLatest: (unit) => `${{ day: "Zum letzten Tag", week: "Zur letzten Woche", month: "Zum letzten Monat" }[unit]} mit Phasen`,
    moreTasks: (n) => `${counted("weitere Aufgabe", "weitere Aufgaben")(n)} anzeigen`,
    together: (n) => `Wiederholt · ${days(n)} zusammen`,
    repeats: { daily: "Wiederholt sich täglich", weekly: "Wiederholt sich wöchentlich", monthly: "Wiederholt sich monatlich" },
    share: (percent, unit) => `${percent}% der Zeit ${{ day: "am Tag", week: "in der Woche", month: "im Monat" }[unit]}`,
    openTask: "Aufgabe öffnen",
    editSession: (time) => `Phase um ${time} ändern`,
    deleteSession: "Phase löschen",
    changeTask: "Aufgabe wechseln",
    addTask: "Aufgabe zuordnen",
    changeTaskTitle: "Andere Aufgabe für diese Phase",
    addTaskTitle: "Aufgabe für diese Phase",
    tasksOf: (day) => `Aufgaben am ${day}`,
    otherTasks: "Andere Aufgaben",
  },

  stats: {
    failed: "Die Statistik ließ sich nicht laden",
    compare: "Beide",
    compareWith: "vergleichen",
    compareBoth: "Euch beide vergleichen",
    span: "Zeitraum",
    periods: { "7d": "7 Tage", month: "Monat", year: "Jahr" },
    custom: "Eigener",
    chooseDays: "Tage wählen",

    completed: "Erledigte Aufgaben",
    noneCompleted: "Keine Aufgaben erledigt",
    focus: "Fokus",
    noFocus: "Keine Fokusphasen",
    onTime: "Pünktlich",
    average: "Im Schnitt",
    perDay: "pro Tag",
    perMonth: "pro Monat",
    perDayShort: "/Tag",
    perMonthShort: "/Monat",
    past: { "7d": "Letzte 7 Tage", month: "Letzte 30 Tage", year: "Letzte 12 Monate" },
    nothingIn: (nothing, past) => `${past}: ${inside(nothing)}`,
    nothingOn: (nothing, day) => `${day}: ${inside(nothing)}`,
    nothingBetween: (nothing, from, to) => `${from} – ${to}: ${inside(nothing)}`,
    before: { "7d": "den 7 Tagen davor", month: "den 30 Tagen davor", year: "den 12 Monaten davor" },
    daysBefore: (n) => (n === 1 ? "den 24 Stunden davor" : `den ${n} Tagen davor`),
    same: (before) => `Wie in ${before}`,
    changed: (change, before) => `${change} zu ${before}`,
    whole: { "7d": "alle 7 Tage", month: "alle 30 Tage", year: "alle 12 Monate" },
    wholeDays: (n) => (n === 1 ? "ganzer Tag" : `${n > 999 ? "" : "alle "}${n} Tage`),

    nothing: "Nichts",
    nothingSpoken: "nichts",
    onTimeCount: (n) => `${n} pünktlich`,
    onTimeAndLate: (onTime, late) => `${onTime} pünktlich, ${late} zu spät`,
    onTimeOf: (onTime, total) => `${onTime} von ${total}`,
    sessions: "Fokusphasen",
    averageShort: (n) => `Ø ${n}m`,
    chart: (measure, unit, name) => `${measure}${name ? ` von ${name}` : ""} pro ${UNITS[unit]}`,

    byLabel: "Labels",
    otherLabels: counted("weiteres", "weitere"),
    withoutLabel: "Ohne Label",
    unpress: "Balken abwählen",
    best: { day: "Bester Tag", week: "Beste Woche", month: "Bester Monat" },
    focusTime: "Fokus",
    shareOf: (percent, unit) => `${percent}% ${{ day: "des Tages", week: "der Woche", month: "des Monats" }[unit]}`,
    late: (n) => `${days(n)} zu spät`,
    doneAt: (time) => <>erledigt um {time}</>,
    inProgress: "In Arbeit",
    listFailed: "Die Liste ließ sich nicht laden",
    noTasksLeft: "Keine Aufgaben mehr",
    noSessionsLeft: "Keine Phasen mehr",

    streaks: "Streaks",
    streaksOf: (name) => `Streaks: ${name}`,
    inARow: "in Folge",
    withTasksDone: "etwas erledigt",
    allHabits: (n) => `Alle ${n} Routinen anzeigen`,

    range: {
      from: "Von",
      to: "Bis",
      previous: { days: "Voriger Monat", months: "Voriges Jahr", years: "Vorige 12 Jahre" },
      next: { days: "Nächster Monat", months: "Nächstes Jahr", years: "Nächste 12 Jahre" },
      monthsOf: (year) => `Monate im Jahr ${year}`,
      years: (from, to) => `Jahre ${from} – ${to}`,
      chooseMonth: (month) => `Monat wählen, jetzt ${month}`,
      chooseYear: (year) => `Jahr wählen, jetzt ${year}`,
      show: "Anzeigen",
      bars: (unit) => `1 Balken je ${UNITS[unit]}`,
      most: (years) => `höchstens ${years} Jahre`,
    },
  },

  account: {
    open: "Kontomenü öffnen",
    title: "Konto",
    changePhoto: "Profilbild ändern",
    music: "Musik",
    songs,
    allSettings: "Alle Einstellungen",
    ctrl: "Strg",
    signOut: "Abmelden",
  },

  settings: {
    title: "Einstellungen",
    close: "Einstellungen schließen",
    sections: { account: "Konto", pairing: "Partner", general: "Allgemein", reminders: "Erinnerungen", timer: "Timer", labels: "Labels", data: "Daten" },
    list: "Bereiche der Einstellungen",
    find: "Suchen",
    failed: "Die Einstellungen ließen sich nicht laden. Prüfe deine Verbindung und öffne sie noch einmal.",
    hints: {
      account: "Profilbild, Abmelden",
      pairedWith: (name) => `Verbunden mit ${name}`,
      notPaired: "Noch nicht verbunden",
      general: "Design, Datum und Uhrzeit",
      timer: "Dauer, Musik, Gong",
      labels: counted("Label", "Labels"),
      data: "Exportieren, aufräumen",
    },
    alsoFoundBy: {
      photo: "avatar foto",
      signOut: "ausloggen logout",
      nickname: "name",
      shareTimer: "timer fokus",
      palette: "theme farben weihnachten",
      snow: "weihnachten schneeflocken effekt",
      fireworks: "neujahr silvester pfirsichblüten effekt",
      language: vi.settings.alsoFoundBy.language,
      reminders: "mitteilungen benachrichtigungen",
      music: "songs lieder",
      songs: "musik lieder",
      export: "json csv datei herunterladen",
    },

    profile: "Profil",
    photo: "Profilbild",
    photoSeen: (name) => `${name ?? "Dein Lieblingsmensch"} sieht dieses Bild auch`,
    changePhoto: "Bild ändern",
    signedInWith: "Mit Google angemeldet",

    partner: "Dein Lieblingsmensch",
    pairedSince: (day) => `verbunden seit ${day}`,
    nickname: "Spitzname",
    nicknameSeen: (nickname) => `${nickname ?? "Noch keiner"} · nur du siehst ihn`,
    setNickname: "Vergeben",
    timeZoneOf: (name) => `${of(name)} Zeitzone`,
    sharing: "Teilen",
    shareTimer: "Laufenden Timer teilen",
    shareTimerWords: (name) => `${name} sieht die Uhr und den Namen der Aufgabe. Private Aufgaben bleiben ohne Namen.`,
    unpair: "Verbindung beenden",
    unpairTitle: "Daten nicht mehr gegenseitig sehen",
    unpairWords: "Die eigenen Daten bleiben erhalten",

    invite: "Lieblingsmenschen einladen",
    code: "Dein Einladungscode",
    codeTime: (h, m) => `Gilt einmal · noch ${h} Std. ${m} Min.`,
    codeOver: "Der Code ist abgelaufen, erstelle einen neuen",
    copyCode: "Code kopieren",
    copyFailed: "Das Kopieren hat nicht geklappt. Halte den Code gedrückt, um ihn zu kopieren.",
    newCode: "Neuer Code",
    haveCode: "Hast du einen Code bekommen?",
    enterCode: "Einladungscode eingeben",
    enterCodeWords: "Die 6 Zeichen, die dein Lieblingsmensch dir geschickt hat",
    enterCodeButton: "Eingeben",

    look: "Darstellung",
    palette: "Design",
    paletteWords: "Gilt auf allen deinen Geräten",
    snow: "Schneefall",
    snowWords: "Je mehr du schaffst, desto dichter schneit es",
    fireworks: "Feuerwerk",
    fireworksWords: "Je mehr du schaffst, desto prächtiger wird es",
    language: "Sprache",
    languageWords: (name) => `${name ?? "Dein Lieblingsmensch"} behält die eigene Sprache`,
    dateAndTime: "Datum und Uhrzeit",
    weekStart: "Wochenbeginn",
    weekStarts: { 1: "Montag", 7: "Sonntag" },
    weekStartWords: "Für Kalender und Wochenverlauf",
    timeZone: "Zeitzone",
    timeZoneWords: (name) => (name ? `Auch ${of(name)} Zeiten richten sich danach` : "Auch die Zeiten deines Lieblingsmenschen richten sich danach"),

    taskReminders: "Aufgaben",
    lead: "Übliche Erinnerung",
    leadWords: "Für neue Aufgaben mit Uhrzeit",
    allDayReminder: "Erinnerung an ganztägige Aufgaben",
    allDayReminderWords: "Für Aufgaben ohne Uhrzeit",

    sessions: "Phasen",
    lengths: "Dauer",
    lengthsNow: (focus, short, long) => `Pomodoro ${focus} · Pausen ${short} und ${long} Min.`,
    autoStart: "Nächste Phase von selbst starten",
    autoStartWords: "Geht ohne Nachfrage in die Pause über",
    sound: "Ton",
    music: "Musik im Fokus",
    musicWords: "Nicht in den Pausen",
    songs: "Diese Songs spielen",
    songsNow: (n) => `${songs(n)}, zufällige Reihenfolge`,
    chooseSongs: "Songs wählen",
    bell: "Gong",
    bells: { single: "Ein Klang", two_notes: "Zwei Töne", wind_chime: "Windspiel", off: "Kein Gong" },
    bellNow: (bell) => `${bell} · nach jeder Phase und Pause`,
    bellOff: "Aus",

    labels: "Deine Labels",
    addLabel: "Neues Label",
    editLabel: "Label ändern",
    editLabelOf: (name) => `Label ${name} ändern`,
    ownLabels: (name) => `${name ?? "Dein Lieblingsmensch"} hat eigene Labels`,

    backup: "Sicherung",
    export: "Daten exportieren",
    exportWords: "Lade deine Aufgaben, Routinen und Fokusphasen herunter",
    exportButton: "Exportieren",
    cleanUp: "Aufräumen",
    deleteDone: "Erledigte Aufgaben löschen",
    deleteDoneWords: "Lässt sich nicht rückgängig machen",
    deleteDoneNow: (n) => `${tasks(n)} · lässt sich nicht rückgängig machen`,

    popups: {
      exportWords: (name) => `Mit deinen privaten Aufgaben, ohne die Daten von ${name ?? "deinem Lieblingsmenschen"}`,
      format: "Format",
      formats: { json: "Eine vollständige Datei", csv: "Eine Datei je Tabelle, als .zip" },
      download: "Herunterladen",
      deleteDone: (n) => `${doneTasks(n)} löschen?`,
      deleteDoneWords: "Das lässt sich nicht rückgängig machen. Auch die Statistik vergangener Tage ändert sich.",
      deleteDoneButton: (n) => `${tasks(n)} löschen`,

      labelName: "Name des Labels",
      labelTaken: "Du hast schon ein Label mit diesem Namen",
      deleteLabel: "Label löschen",
      deleteLabelWords: "Aufgaben mit diesem Label haben danach keins mehr",

      nicknameOf: (name) => `Spitzname für ${name}`,
      nicknameWords: (name) => `Nur du siehst ihn, in der ganzen App statt ${name}`,
      nicknameEmpty: (name) => `Leer lassen, um ${name} zu sehen`,
      theirCode: "Code deines Lieblingsmenschen",
      enterCode: "Code eingeben",
      enterCodeWords: "Groß- oder Kleinbuchstaben, beides geht",
      pair: "Verbinden",
      pairWith: (name) => `Mit ${name} verbinden?`,
      pairWords: "Ihr seht dann gegenseitig eure Daten, außer private Aufgaben. Die Verbindung könnt ihr jederzeit beenden.",
      unpairFrom: (name) => `Verbindung mit ${name} beenden?`,
      unpairWords: "Ihr seht eure Daten dann nicht mehr gegenseitig. Die eigenen Daten bleiben erhalten.",

      photoTypes: "JPG, PNG oder WebP, höchstens 5 MB",
      choosePhoto: "Bild wählen",
      chooseOther: "Anderes Bild",
      placePhoto: "Bild ausrichten",
      placePhotoWords: "Zieh das Bild, bis der Kreis das Richtige zeigt",
      shownPart: "Ausschnitt im Kreis",
      zoom: "Vergrößern",

      lengths: "Dauer der Phasen",
      lengthsWords: "Jeweils 1 bis 180 Minuten",
      less: "Weniger",
      more: "Mehr",
      songsWords: "Es spielen nur Songs mit Häkchen, in zufälliger Reihenfolge",
      songSources: "Herkunft der Musik und Lizenzen",
      stopSong: (title) => `${title} stoppen`,
      trySong: (title) => `${title} anhören`,
      playSong: (title) => `${title} abspielen`,
      bellWords: "Klingt einmal, wenn eine Phase oder eine Pause endet",
      tryBell: (bell) => `${bell} anhören`,
    },
  },

  problem: {
    screen: { title: ["Entschuldige,", "hier klemmt etwas"], more: ["Der Fehler ist gemeldet, damit er behoben wird.", "Alles Gespeicherte ist noch da."] },
    data: { title: ["Die Daten kommen nicht an"], more: ["Unser Server hat gerade Probleme, es liegt nicht an deinem Gerät.", "Gespeichertes geht nicht verloren."] },
    address: { title: ["Diese Seite gibt es nicht"], more: ["Vielleicht ist die Adresse vertippt, oder die Seite ist umgezogen"] },
    retry: "Noch einmal",
    toStart: "Zur Startseite",
  },

  landing: {
    logo: `Logo der ${APP_NAME}`,
    signIn: "Mit Google anmelden",
    firstTime: "Beim ersten Anmelden wird dein Konto angelegt",

    hero: {
      title: ["Eure To-dos,", "Seite an Seite"],
      letter:
        "Ihr Lieben, hier ist eine kleine App, an der ich zu Weihnachten gebastelt habe. Nutzt sie mit eurem Lieblingsmenschen für ein entspanntes, romantisches Work-Date. Nichts für euch? Geht auch allein oder mit dem besten Freund oder der besten Freundin.",
      enjoy: "Viel Spaß",
    },

    guide: {
      dots: "drei Punkte nebeneinander",
      dotsUpright: "drei Punkte übereinander",
      title: "Auf den Home-Bildschirm",
      words: "Öffnet sich dann wie eine\u00a0App",
      install: `${SHORT_NAME} installieren`,
      iphone: {
        share: (dots) => (
          <>
            Tippe auf {dots} und dann auf <b>Teilen</b>
          </>
        ),
        shareOr: "Ältere iPhones: auf\u00a0Teilen",
        add: (
          <>
            Scrolle nach unten und wähle <b>Zum Home-Bildschirm</b>
          </>
        ),
        confirm: (
          <>
            Tippe auf <b>Hinzufügen</b>, öffne das neue Symbol und melde dich&nbsp;an
          </>
        ),
        confirmKey: "Hinzufügen",
      },
      android: {
        menu: (dots) => <>Tippe oben rechts auf {dots}</>,
        add: (
          <>
            Wähle <b>Installieren und Verknüpfung erstellen</b>
          </>
        ),
        addOr: "Oder: Zum Startbildschirm\u00a0hinzufügen",
        confirm: (
          <>
            Tippe auf <b>Installieren</b>
          </>
        ),
        confirmKey: "Installieren",
      },
      outside: {
        title: (browser) => `Zum Anmelden in ${browser} öffnen`,
        words: "Google erlaubt das Anmelden in Apps wie Zalo oder Messenger nicht",
        menu: (dots, dotsUpright) => (
          <>
            Tippe in der Ecke auf {dots} oder {dotsUpright}
          </>
        ),
        open: (
          <>
            Wähle <b>Im Browser öffnen</b>
          </>
        ),
        openOr: (browser) => `Oder: In ${browser} öffnen`,
        copyHint: (browser) => `Nicht zu finden? Kopiere die Adresse und füge sie in ${browser} ein.`,
        copy: "Kopieren",
        copied: "Adresse kopiert",
        copyFailed: (address) => <>Das Kopieren hat nicht geklappt. Halte die Adresse gedrückt, um sie zu kopieren: {address}</>,
      },
    },

    days: {
      title: "Eure Tage auf einen Blick",
      wordsPhone:
        `Die ${APP_NAME} ist eine To-do-Liste für genau zwei Menschen. Die Aufgaben von Minh erscheinen auch bei Xiao Baoo: zum Ansehen, nicht zum Ändern, und in Xiao Baoos Zeitzone.`,
      words: "Die Aufgaben von Minh erscheinen auch bei Xiao Baoo: zum Ansehen, nicht zum Ändern. In zwei Zeitzonen zeigt jedes Handy die eigene Zeit.",
      try: (side) => <>Eine Überraschung geplant? Schalte Privat ein. Schalte es zum Ausprobieren aus und schau {side("unten", "daneben")} auf Xiao Baoos Handy.</>,
      devices: ["Das Handy von Minh", "Xiao Baoos Handy, gerade in Hangzhou"],
    },
    focus: {
      title: "Wissen, wann du schreiben kannst",
      words: "Xiao Baoo startet einen Timer für den Bericht, und dein Handy zeigt die laufende Uhr und woran Xiao Baoo sitzt. Schreib, wenn die Zeit um ist.",
      music: "Dazu läuft Musik ohne Gesang, und am Ende klingt ein leiser Gong",
    },
    streaks: {
      title: "Das Feuer am Brennen halten",
      words: "Jede Routine hat eine Flamme. Je länger die Streak, desto stärker brennt sie.",
      flames: "Die Flamme nach 3, 12 und 40 Tagen",
    },
    week: {
      title: "Wer war fleißiger?",
      words: "Schaltet „Beide“ ein und seht nebeneinander, was ihr jeden Tag geschafft habt",
    },
    end: {
      title: "Zwei Menschen, ein Code",
      you: "Du",
      partner: "Dein Schatz",
      steps: [
        { title: "Mit Google anmelden", words: "Beim ersten Mal wird dein Konto angelegt" },
        { title: "Code verschicken", words: "Er hat 6 Zeichen und gilt 24 Stunden" },
        { title: "Dein Lieblingsmensch gibt ihn ein", words: "Ab dann seht ihr gegenseitig euren Tag" },
      ],
    },

    samples: {
      tasksToday: (count) => `${count} Aufgaben heute`,
      meeting: "Morgenbesprechung",
      report: "Wochenbericht senden",
      gym: "Fitnessstudio",
      reading: "30 Minuten lesen",
      market: "Fürs Abendessen einkaufen",
      run: "5 km laufen",
      exam: "Für die Prüfung lernen",
      gift: "Geschenk für Xiao Baoo",
      study: "Lernen",
      habit: "Lesen",
      pages: "Seiten",
    },
  },
};
