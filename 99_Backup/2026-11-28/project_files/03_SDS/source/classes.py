# Class model of CupPo. Single source of truth for class diagrams and class specifications.
# method: (visibility, name, params "name: Type = purpose; ...", return type, purpose)
# attribute: (visibility, name, type, purpose)

CLASSES = {}

def C(name, kind, pkg, desc, attrs=(), methods=()):
    CLASSES[name] = dict(name=name, kind=kind, pkg=pkg, desc=desc, attrs=list(attrs), methods=list(methods))

def svc(n):  # private dependency attribute
    return ("-", n[0].lower() + n[1:], n, f"Business logic used by this class ({n}).")

R = "Promise<Response>"  # route handler result: JSON body ApiResponse<T>

# ---------------------------------------------------------------- Views (Client UI)
V = "view"
C("LoginView", V, "app/(auth)/login", "SC-01 Login screen with the Google sign-in button.", [],
  [("+", "clickSignInWithGoogle", "", "void", "Starts the Google sign-in through Supabase Auth."),
   ("+", "showError", "code: string = message code, e.g. MSG01", "void", "Shows a message in red on the screen.")])
C("AppShellView", V, "app/(main)/layout", "Layout of the signed-in app: header, bottom tab bar, the 'Của tôi / Của người ấy' switch and the offline banner.", [],
  [("+", "switchPerson", "target: 'me' | 'partner' = whose data to show", "void", "Switches the current tab between own data and the partner's data."),
   ("+", "renderReadOnly", "readOnly: boolean = true when showing the partner", "void", "Hides every write control when showing the partner."),
   ("+", "open", "", "void", "Starts the app: restores the cached data from OfflineStore, then refreshes it from the API."),
   ("+", "onOnline", "", "void", "Refetches every visible query when the connection comes back."),
   ("+", "showOfflineBanner", "updatedAt: string = time of the cached data", "void", "Shows MSG05 when the device is offline.")])
C("TodayView", V, "app/(main)/tasks", "SC-02 Tasks (Hôm nay): Overdue, Today and Upcoming groups.", [],
  [("+", "open", "ownerId: string = whose tasks to show", "void", "Loads and shows the task groups."),
   ("+", "tickTask", "taskId: string = task to complete", "void", "Marks the task as done with an optimistic update."),
   ("+", "swipeToDelete", "taskId: string = task to delete", "void", "Hides the task and shows the Undo bar (MSG07)."),
   ("+", "clickUndo", "", "void", "Cancels a pending delete before it is sent."),
   ("+", "chooseDeleteScope", "scope: 'this' | 'series' = MSG06 answer", "void", "Chooses the scope when deleting a recurring task.")])
C("TaskDetailView", V, "app/(main)/tasks/[id]", "SC-04 Task Details.", [],
  [("+", "open", "taskId: string = task to show", "void", "Loads the task with its sub-tasks and focus time."),
   ("+", "tickSubtask", "subtaskId: string = item; isDone: boolean = new state", "void", "Ticks or unticks a checklist item.")])
C("TaskFormView", V, "app/(main)/tasks/form", "SC-05 Add / Edit Task form.", [],
  [("+", "open", "taskId?: string = task to edit; date?: string = preset day", "void", "Opens an empty or filled form."),
   ("+", "submit", "form: TaskFormValues = values typed by the user", "void", "Validates the form and saves the task."),
   ("+", "chooseEditScope", "scope: 'this' | 'series' = scope for a recurring task", "void", "Chooses the scope when editing a recurring task.")])
C("SearchView", V, "app/(main)/search", "SC-03 Search screen.", [],
  [("+", "typeKeyword", "keyword: string = text typed", "void", "Searches after a short pause while typing."),
   ("+", "applyFilter", "status?: TaskStatus = Not done / Done; labelId?: string = label", "void", "Filters the results.")])
C("LabelManagementView", V, "app/(main)/settings/labels", "SC-14 Label Management.", [],
  [("+", "open", "", "void", "Loads the owner's labels."),
   ("+", "addLabel", "name: string = label name; color: string = colour key", "void", "Creates a label."),
   ("+", "editLabel", "labelId: string = label; name: string = new name; color: string = new colour", "void", "Changes a label."),
   ("+", "deleteLabel", "labelId: string = label", "void", "Deletes a label after MSG15.")])
C("CalendarView", V, "app/(main)/calendar", "SC-06 Calendar (Lịch): Month / Week view and the selected-day schedule.", [],
  [("+", "open", "ownerId: string = whose calendar; view: 'month' | 'week' = mode", "void", "Loads the days with tasks."),
   ("+", "selectDay", "date: string = selected day", "void", "Shows the schedule of the day."),
   ("+", "clickAddOnDay", "date: string = selected day", "void", "Opens the task form with the date filled in (UC-17).")])
C("SettingsView", V, "app/(main)/settings", "SC-13 Settings.", [],
  [("+", "open", "", "void", "Loads the settings."),
   ("+", "changeSetting", "patch: SettingsRequest = changed values", "void", "Saves changed settings."),
   ("+", "toggleNotifications", "on: boolean = switch state", "void", "Enables or disables push on this device."),
   ("+", "clickDeleteCompleted", "", "void", "Bulk deletes completed tasks after MSG14."),
   ("+", "clickSignOut", "", "void", "Signs out of this device.")])
C("TimerView", V, "app/(main)/timer", "SC-07 Timer (Hẹn giờ): Pomodoro, breaks, custom timer and stopwatch.", [],
  [("+", "open", "ownerId: string = whose timer", "void", "Shows the running session, if any (OI-07 for the partner)."),
   ("+", "clickStart", "type: SessionType = session type; minutes: number = duration; taskId?: string = linked task", "void", "Starts a session."),
   ("+", "tick", "", "void", "Recomputes the time left from endsAt every second."),
   ("+", "clickStop", "", "void", "Stops the running session."),
   ("+", "showTimeUp", "", "void", "Shows MSG11 with vibration and sound when the app is open.")])
C("FocusHistoryView", V, "app/(main)/timer/history", "SC-08 Focus History.", [],
  [("+", "open", "ownerId: string = whose history; period: 'day' | 'week' | 'month' = grouping", "void", "Loads the saved sessions."),
   ("+", "swipeToDelete", "sessionId: string = session", "void", "Deletes a session.")])
C("HabitListView", V, "app/(main)/habits", "SC-09 Habits (Thói quen): today's habit cards.", [],
  [("+", "open", "ownerId: string = whose habits", "void", "Loads today's habits with progress and streaks."),
   ("+", "tapCheck", "habitId: string = habit", "void", "Adds one check for today."),
   ("+", "archiveHabit", "habitId: string = habit; archived: boolean = archive or restore", "void", "Archives or restores a habit."),
   ("+", "deleteHabit", "habitId: string = habit", "void", "Permanently deletes a habit after MSG13.")])
C("HabitFormView", V, "app/(main)/habits/form", "SC-10 Add / Edit Habit.", [],
  [("+", "submit", "form: HabitFormValues = values typed by the user", "void", "Validates and saves the habit.")])
C("HabitDetailView", V, "app/(main)/habits/[id]", "SC-11 Habit Details.", [],
  [("+", "open", "habitId: string = habit", "void", "Shows streaks, % completion, monthly calendar and chart."),
   ("+", "tapPastDay", "date: string = past day", "void", "Adds a check for a past day (UC-30).")])
C("StatisticsView", V, "app/(main)/stats", "SC-12 Statistics (Thống kê).", [],
  [("+", "open", "ownerId: string = whose statistics; period: Period = 7 days / Month / Year", "void", "Loads the tiles and charts."),
   ("+", "toggleCompare", "on: boolean = compare mode", "void", "Shows both people side by side.")])
C("ExportView", V, "app/(main)/settings/export", "SC-15 Export Data.", [],
  [("+", "clickExport", "format: 'json' | 'csv' = file format", "void", "Downloads the user's own data."),
   ("-", "buildFile", "data: ExportDataDto = all own data; format: 'json' | 'csv' = format", "Blob", "Builds the JSON file or the CSV zip with JSZip and PapaParse.")])
C("ServiceWorker", V, "sw", "Service Worker built with Serwist: caches the app shell, keeps the last data and receives push messages.", [],
  [("+", "onPush", "event: PushEvent = message from the push service", "void", "Shows the notification."),
   ("+", "onNotificationClick", "event: NotificationEvent = clicked notification", "void", "Opens or focuses the app on the related task."),
   ("+", "onFetch", "event: FetchEvent = request of the page", "Response", "Serves the app shell and GET data from cache when offline."),
   ("+", "subscribePush", "vapidPublicKey: string = server public key", "PushSubscriptionJSON", "Registers the device with the browser push service.")])

# ---------------------------------------------------------------- Controllers (Presentation API)
K = "controller"
C("AuthController", K, "app/auth/callback, app/api/auth", "Handles the OAuth callback and sign-out.",
  [svc("AuthService"), svc("ProfileService")],
  [("+", "handleCallback", "request: NextRequest = request with the OAuth code", R, "GET /auth/callback. Exchanges the code for a session, checks the allow list and creates the profile on the first sign-in."),
   ("+", "signOut", "", R, "POST /api/auth/sign-out. Ends the session on this device."),
   ("+", "getSession", "", R, "GET /api/auth/session. Returns SessionUserDto of the current user and the partner.")])
C("TaskController", K, "app/api/tasks", "REST endpoints of tasks and sub-tasks.",
  [svc("TaskService"), svc("SearchService"), svc("ProfileService")],
  [("+", "getTasks", "query: TaskQuery = owner, label and status filter", R, "GET /api/tasks. Returns TaskGroupsDto."),
   ("+", "getTask", "id: string = task id", R, "GET /api/tasks/{id}. Returns TaskDto with sub-tasks."),
   ("+", "createTask", "body: CreateTaskRequest = new task", R, "POST /api/tasks. Returns the created TaskDto."),
   ("+", "updateTask", "id: string = task id; body: UpdateTaskRequest = changes and scope", R, "PATCH /api/tasks/{id}. Returns the updated TaskDto."),
   ("+", "completeTask", "id: string = task id", R, "POST /api/tasks/{id}/complete. Returns CompleteTaskResultDto."),
   ("+", "deleteTask", "id: string = task id; scope: DeleteScope = this or series", R, "DELETE /api/tasks/{id}?scope=."),
   ("+", "toggleSubtask", "taskId: string = parent task; subtaskId: string = item; body: ToggleSubtaskRequest = new state", R, "PATCH /api/tasks/{taskId}/subtasks/{subtaskId}."),
   ("+", "searchTasks", "query: SearchQuery = keyword and filters", R, "GET /api/tasks/search. Returns TaskDto[]."),
   ("+", "deleteCompleted", "", R, "DELETE /api/tasks/completed. Bulk deletes own done tasks (UC-36).")])
C("LabelController", K, "app/api/labels", "REST endpoints of labels.",
  [svc("LabelService")],
  [("+", "getLabels", "ownerId: string = owner of the label set", R, "GET /api/labels. Returns LabelDto[]."),
   ("+", "createLabel", "body: LabelRequest = name and colour", R, "POST /api/labels."),
   ("+", "updateLabel", "id: string = label id; body: LabelRequest = name and colour", R, "PATCH /api/labels/{id}."),
   ("+", "deleteLabel", "id: string = label id", R, "DELETE /api/labels/{id}.")])
C("CalendarController", K, "app/api/calendar", "Read-only endpoints of the calendar.",
  [svc("CalendarService"), svc("ProfileService")],
  [("+", "getRange", "query: CalendarQuery = owner and date range", R, "GET /api/calendar. Returns CalendarDayDto[] (task count per day)."),
   ("+", "getDay", "query: DayQuery = owner and day", R, "GET /api/calendar/day. Returns DayScheduleDto.")])
C("PushController", K, "app/api/push-subscriptions", "Registers devices for Web Push.",
  [svc("PushService")],
  [("+", "subscribe", "body: PushSubscriptionRequest = endpoint and keys", R, "POST /api/push-subscriptions."),
   ("+", "unsubscribe", "endpoint: string = device endpoint", R, "DELETE /api/push-subscriptions.")])
C("JobController", K, "app/api/jobs/dispatch", "Entry point of the every-minute job called by pg_cron.",
  [svc("ReminderDispatchService"), ("-", "jobSecret", "string", "Shared secret expected in the Authorization header.")],
  [("+", "dispatch", "request: NextRequest = call from pg_net", R, "POST /api/jobs/dispatch. Checks the secret and runs the dispatch. Returns DispatchResultDto.")])
C("TimerController", K, "app/api/timer", "REST endpoints of timer sessions.",
  [svc("TimerService"), svc("ProfileService")],
  [("+", "startSession", "body: StartTimerRequest = type, minutes, task", R, "POST /api/timer/sessions. Returns TimerSessionDto."),
   ("+", "stopSession", "id: string = session id", R, "POST /api/timer/sessions/{id}/stop."),
   ("+", "completeSession", "id: string = session id", R, "POST /api/timer/sessions/{id}/complete. Called by the open app at the end time."),
   ("+", "getActiveSession", "ownerId: string = owner", R, "GET /api/timer/active. Returns the running session or null."),
   ("+", "getHistory", "query: FocusHistoryQuery = owner and period", R, "GET /api/timer/sessions. Returns FocusHistoryDto."),
   ("+", "deleteSession", "id: string = session id", R, "DELETE /api/timer/sessions/{id}.")])
C("HabitController", K, "app/api/habits", "REST endpoints of habits and check-ins.",
  [svc("HabitService"), svc("ProfileService")],
  [("+", "getHabits", "query: HabitQuery = owner, date, archived", R, "GET /api/habits. Returns HabitDto[]."),
   ("+", "getHabit", "id: string = habit id; month: string = yyyy-MM", R, "GET /api/habits/{id}. Returns HabitDetailDto."),
   ("+", "createHabit", "body: HabitRequest = habit fields", R, "POST /api/habits."),
   ("+", "updateHabit", "id: string = habit id; body: HabitRequest = habit fields", R, "PATCH /api/habits/{id}."),
   ("+", "checkIn", "id: string = habit id; body: CheckInRequest = date and delta", R, "POST /api/habits/{id}/check-ins. Returns HabitDto."),
   ("+", "setArchived", "id: string = habit id; archived: boolean = archive or restore", R, "PATCH /api/habits/{id}/archive."),
   ("+", "deleteHabit", "id: string = habit id", R, "DELETE /api/habits/{id}.")])
C("StatisticsController", K, "app/api/statistics", "Read-only statistics endpoints.",
  [svc("StatisticsService"), svc("ProfileService")],
  [("+", "getStatistics", "query: StatisticsQuery = owner and period", R, "GET /api/statistics. Returns StatisticsDto."),
   ("+", "compare", "query: StatisticsQuery = period", R, "GET /api/statistics/compare. Returns CompareDto.")])
C("SettingsController", K, "app/api/settings", "Endpoints of personal settings.",
  [svc("SettingsService")],
  [("+", "getSettings", "", R, "GET /api/settings. Returns SettingsDto."),
   ("+", "updateSettings", "body: SettingsRequest = changed values", R, "PATCH /api/settings. Returns SettingsDto.")])
C("ExportController", K, "app/api/export", "Returns the user's own data for export.",
  [svc("ExportService")],
  [("+", "getExportData", "", R, "GET /api/export. Returns ExportDataDto (own data only, private tasks included).")])

# ---------------------------------------------------------------- Services (Business Logic)
S = "service"
def db():
    return ("-", "db", "SupabaseDb", "Typed Supabase client bound to the caller's JWT (RLS applies).")

C("AuthService", S, "server/services", "Authentication with Supabase Auth and the 2-email allow list.",
  [("-", "supabaseAuth", "SupabaseAuthClient", "Supabase Auth API."), ("-", "allowedEmails", "string[]", "The 2 allowed emails, from the environment (BR-01).")],
  [("+", "exchangeCode", "code: string = OAuth code from Google", "Promise<AuthUser>", "Exchanges the code for a session stored in httpOnly cookies."),
   ("+", "isAllowed", "email: string = Google email", "boolean", "Checks the email against the allow list."),
   ("+", "signOut", "", "Promise<void>", "Ends the session and clears the cookies."),
   ("+", "getCurrentUser", "", "Promise<AuthUser | null>", "Reads the user from the session cookie.")])
C("ProfileService", S, "server/services", "Profiles, partner link and owner/viewer resolution.",
  [db()],
  [("+", "bootstrapProfile", "user: AuthUser = signed-in user", "Promise<User>", "Creates the user row and default settings on the first sign-in (BR-02)."),
   ("+", "resolveAccess", "viewerId: string = signed-in user; ownerId?: string = requested owner", "Promise<AccessContext>", "Returns the owner id, the owner's time zone and readOnly = viewer is not the owner.")])
C("TaskService", S, "server/services", "Business rules of tasks and sub-tasks.",
  [db(), svc("RecurrenceService"), svc("ReminderService"), svc("SearchService")],
  [("+", "listTasks", "access: AccessContext = owner and viewer; query: TaskQuery = filters", "Promise<TaskGroupsDto>", "Returns Overdue / Today / Upcoming groups and the x/y progress in the owner's time zone (BR-11)."),
   ("+", "getTask", "access: AccessContext = owner and viewer; id: string = task", "Promise<TaskDto>", "Returns one task with its sub-tasks."),
   ("+", "createTask", "userId: string = owner; req: CreateTaskRequest = new task", "Promise<TaskDto>", "Validates BR-12, saves the task, its sub-tasks, its series and its reminder."),
   ("+", "updateTask", "userId: string = owner; id: string = task; req: UpdateTaskRequest = changes", "Promise<TaskDto>", "Applies the changes to this occurrence or to the series and replaces unsent reminders (BR-22)."),
   ("+", "completeTask", "userId: string = owner; id: string = task", "Promise<CompleteTaskResultDto>", "Sets Done, completed_at and is_on_time (BR-19) and creates the next occurrence (BR-13)."),
   ("+", "deleteTask", "userId: string = owner; id: string = task; scope: DeleteScope = this or series", "Promise<void>", "Deletes the task, or every not-done occurrence of the series (BR-18)."),
   ("+", "toggleSubtask", "userId: string = owner; subtaskId: string = item; isDone: boolean = new state", "Promise<SubtaskDto>", "Ticks or unticks a checklist item; never completes the parent (BR-16)."),
   ("+", "deleteCompleted", "userId: string = owner", "Promise<number>", "Deletes all own done tasks and returns how many were deleted."),
   ("+", "addFocusTime", "taskId: string = task; seconds: number = focus time", "Promise<void>", "Adds the time of a completed session to the task (BR-26)."),
   ("-", "isOnTime", "completedAt: Date = completion time; dueDate: string = due day; timeZone: string = owner's zone", "boolean", "True when completed on or before the due day in the owner's zone.")])
C("RecurrenceService", S, "server/services", "Recurring series and the next occurrence.",
  [db()],
  [("+", "createSeries", "userId: string = owner; rule: RecurrenceRule = type and end", "Promise<Recurrence>", "Saves the rule of a new series."),
   ("+", "createNextOccurrence", "task: Task = completed occurrence", "Promise<Task | null>", "Creates the next occurrence with sub-tasks unticked (BR-15), or null when the series has ended."),
   ("+", "nextDueDate", "series: Recurrence = rule; current: string = current due day", "string", "Computes the next day; a missing day of month falls on the last day (BR-14)."),
   ("+", "updateSeries", "seriesId: string = series; patch: TaskPatch = changes", "Promise<void>", "Applies changes to every not-done occurrence of the series."),
   ("+", "deleteSeries", "seriesId: string = series", "Promise<void>", "Deletes every not-done occurrence and the rule.")])
C("ReminderService", S, "server/services", "Computes and stores reminders of tasks and habits.",
  [db()],
  [("+", "computeRemindAt", "task: Task = task; settings: Settings = owner settings; timeZone: string = owner's zone", "Date | null", "Start time minus lead time; for all-day tasks the all-day reminder time of the due day minus lead time (BR-21)."),
   ("+", "replaceForTask", "task: Task = saved task", "Promise<void>", "Deletes unsent reminders of the task and inserts the new one (BR-22)."),
   ("+", "deleteForTasks", "taskIds: string[] = tasks", "Promise<void>", "Deletes unsent reminders of the tasks."),
   ("+", "scheduleNextForHabit", "habit: Habit = habit", "Promise<void>", "Replaces the unsent reminder of the habit with the next one on an applicable weekday (OI-11)."),
   ("+", "deleteForHabit", "habitId: string = habit", "Promise<void>", "Deletes unsent reminders of the habit."),
   ("+", "recomputeForUser", "userId: string = owner", "Promise<void>", "Recomputes every unsent reminder after the time zone or the all-day reminder time changes.")])
C("SearchService", S, "server/services", "Diacritic-insensitive search of tasks.",
  [db()],
  [("+", "search", "access: AccessContext = owner and viewer; query: SearchQuery = keyword and filters", "Promise<TaskDto[]>", "Normalizes the keyword and searches search_text (BR-35)."),
   ("+", "buildSearchText", "task: Task = task; labelName?: string = label; subtasks: Subtask[] = items", "string", "Builds the normalized text stored in tasks.search_text.")])
C("LabelService", S, "server/services", "Rules of the personal label set.",
  [db()],
  [("+", "listLabels", "ownerId: string = owner", "Promise<LabelDto[]>", "Returns the owner's labels."),
   ("+", "createLabel", "userId: string = owner; req: LabelRequest = name and colour", "Promise<LabelDto>", "Creates a label; the name must be unique in the set."),
   ("+", "updateLabel", "userId: string = owner; id: string = label; req: LabelRequest = name and colour", "Promise<LabelDto>", "Changes a label."),
   ("+", "deleteLabel", "userId: string = owner; id: string = label", "Promise<void>", "Deletes a label; tasks using it get no label (open issue OI-01).")])
C("CalendarService", S, "server/services", "Calendar views built from tasks.",
  [db()],
  [("+", "getRange", "access: AccessContext = owner and viewer; from: string = first day; to: string = last day", "Promise<CalendarDayDto[]>", "Counts tasks per day for the dots of the month or week."),
   ("+", "getDay", "access: AccessContext = owner and viewer; date: string = day", "Promise<DayScheduleDto>", "Returns all-day tasks and timed tasks of the day, converted to the viewer's zone.")])
C("PushService", S, "server/services", "Device registration and sending of Web Push messages.",
  [db(), ("-", "vapid", "VapidSettings", "VAPID keys and subject from the environment.")],
  [("+", "saveSubscription", "userId: string = owner; req: PushSubscriptionRequest = endpoint and keys", "Promise<void>", "Inserts or updates the device row."),
   ("+", "removeSubscription", "userId: string = owner; endpoint: string = device", "Promise<void>", "Deletes the device row."),
   ("+", "sendToUser", "userId: string = receiver; payload: PushPayloadDto = notification", "Promise<SendResult>", "Sends to every device of the user with web-push; deletes devices answering 404 or 410 (BR-23).")])
C("ReminderDispatchService", S, "server/jobs", "Work of the every-minute job. Uses the service-role client.",
  [("-", "adminDb", "SupabaseDb", "Service-role client, server only (bypasses RLS)."), svc("PushService"), svc("ReminderService"), svc("TimerService")],
  [("+", "dispatch", "now: Date = current time (UTC)", "Promise<DispatchResultDto>", "Runs sendDueReminders and notifyEndedSessions."),
   ("+", "sendDueReminders", "now: Date = current time", "Promise<number>", "Sends reminders with remind_at <= now and sent_at null, then marks them sent (MSG08)."),
   ("+", "notifyEndedSessions", "now: Date = current time", "Promise<number>", "Sends MSG09 / MSG10 for running sessions with ends_at <= now and completes them.")])
C("TimerService", S, "server/services", "Timer sessions and focus history.",
  [db(), svc("TaskService")],
  [("+", "start", "userId: string = owner; req: StartTimerRequest = type, minutes, task", "Promise<TimerSessionDto>", "Stops any running session and saves a new one with started_at and ends_at (BR-24)."),
   ("+", "stop", "userId: string = owner; id: string = session", "Promise<void>", "Marks the session stopped (OI-08)."),
   ("+", "complete", "sessionId: string = session; at: Date = end time", "Promise<TimerSession>", "Marks the session completed once and adds focus time to the task (BR-26)."),
   ("+", "getActive", "access: AccessContext = owner and viewer", "Promise<TimerSessionDto | null>", "Returns the running session."),
   ("+", "getHistory", "access: AccessContext = owner and viewer; query: FocusHistoryQuery = period", "Promise<FocusHistoryDto>", "Groups completed sessions by day, week or month with summary tiles."),
   ("+", "deleteSession", "userId: string = owner; id: string = session", "Promise<void>", "Deletes a history entry.")])
C("HabitService", S, "server/services", "Habits and check-ins.",
  [db(), svc("StreakService"), svc("ReminderService")],
  [("+", "listHabits", "access: AccessContext = owner and viewer; query: HabitQuery = date and archived", "Promise<HabitDto[]>", "Returns habits with today's count and streaks."),
   ("+", "getDetail", "access: AccessContext = owner and viewer; id: string = habit; month: string = month shown", "Promise<HabitDetailDto>", "Returns streaks, % completion, the month's logs and the 4-week chart."),
   ("+", "createHabit", "userId: string = owner; req: HabitRequest = fields", "Promise<HabitDto>", "Saves a habit and its first reminder."),
   ("+", "updateHabit", "userId: string = owner; id: string = habit; req: HabitRequest = fields", "Promise<HabitDto>", "Saves changes and recalculates streaks."),
   ("+", "checkIn", "userId: string = owner; id: string = habit; req: CheckInRequest = date and delta", "Promise<HabitDto>", "Adds checks for a day not before start_date (BR-30) and recalculates streaks."),
   ("+", "setArchived", "userId: string = owner; id: string = habit; archived: boolean = new state", "Promise<void>", "Archives or restores a habit (BR-31)."),
   ("+", "deleteHabit", "userId: string = owner; id: string = habit", "Promise<void>", "Deletes the habit, its logs and reminders.")])
C("StreakService", S, "server/services", "Streak calculation of habits.",
  [db()],
  [("+", "recalculate", "habit: Habit = habit; today: string = today in owner's zone", "Promise<Habit>", "Reads the logs, computes and stores current and longest streaks."),
   ("+", "computeStreaks", "logs: HabitLog[] = logs; habit: Habit = schedule and target; today: string = today", "StreakResult", "Counts consecutive done applicable days; non-applicable weekdays are skipped (BR-29).")])
C("StatisticsService", S, "server/services", "Statistics of tasks and focus time.",
  [db()],
  [("+", "getStatistics", "access: AccessContext = owner and viewer; query: StatisticsQuery = period", "Promise<StatisticsDto>", "Computes tiles, bar chart and label breakdown in the owner's zone; private tasks are already removed for the partner (BR-33)."),
   ("+", "compare", "viewerId: string = signed-in user; query: StatisticsQuery = period", "Promise<CompareDto>", "Computes the statistics of both people for compare mode (BR-34)."),
   ("-", "computeDayStreak", "completedDays: string[] = days with a completed task; today: string = today", "number", "Counts consecutive days with at least one completed task (BR-32).")])
C("SettingsService", S, "server/services", "Personal settings and time zone.",
  [db(), svc("ReminderService")],
  [("+", "getSettings", "userId: string = owner", "Promise<SettingsDto>", "Returns the settings and time zone."),
   ("+", "updateSettings", "userId: string = owner; req: SettingsRequest = changed values", "Promise<SettingsDto>", "Saves the values; a new time zone or all-day reminder time recomputes unsent reminders.")])
C("ExportService", S, "server/services", "Collects the user's own data for export.",
  [db()],
  [("+", "collectUserData", "userId: string = owner", "Promise<ExportDataDto>", "Reads every own row of every table (BR-37).")])

# ---------------------------------------------------------------- Entities
E = "entity"
ENTITY_OPS = [("+", "select", "filter: Filter<T> = conditions", "Promise<T[]>", "Reads rows through SupabaseDb (RLS applies)."),
              ("+", "insert", "row: Insert<T> = new row", "Promise<T>", "Inserts a row."),
              ("+", "update", "filter: Filter<T> = conditions; patch: Partial<T> = changes", "Promise<T[]>", "Updates rows."),
              ("+", "delete", "filter: Filter<T> = conditions", "Promise<number>", "Deletes rows.")]

def camel(s):
    p = s.split("_")
    return p[0] + "".join(x.title() for x in p[1:])

TS_TYPE = {"uuid": "string", "text": "string", "date": "string", "time": "string", "timestamptz": "Date",
           "boolean": "boolean", "integer": "number", "smallint": "number", "smallint[]": "number[]",
           "theme_mode": "ThemeMode", "task_priority": "Priority", "task_status": "TaskStatus",
           "repeat_type": "RepeatType", "session_type": "SessionType", "session_status": "SessionStatus"}

def build_entities():
    from tables import TABLES
    for t in TABLES:
        attrs = [("+", camel(f[0]), TS_TYPE[f[1]] + ("" if f[5] else " | null"), f[6]) for f in t["fields"]]
        C(t["entity"], E, "server/entities", f"Row of table {t['name']}. {t['desc']}", attrs, ENTITY_OPS)

build_entities()

# ---------------------------------------------------------------- DTOs
D = "dto"
def DTO(name, desc, fields):
    # fields: (name, type, purpose)
    C(name, D, "types", desc, [("+", f[0], f[1], f[2]) for f in fields], [])

DTO("ApiResponse<T>", "Wrapper of every API response.", [
    ("ok", "boolean", "True on success."), ("data", "T | null", "Payload on success."),
    ("error", "ApiError | null", "Error code (e.g. MSG18) and HTTP status on failure.")])
DTO("SessionUserDto", "Signed-in user and partner returned after sign-in.", [
    ("id", "string", "User id."), ("email", "string", "Google email."), ("displayName", "string", "Name."),
    ("avatarUrl", "string | null", "Picture."), ("timeZone", "string", "IANA time zone."),
    ("partner", "PartnerDto", "Partner id, name, avatar and time zone.")])
DTO("TaskQuery", "Filter of the task list.", [
    ("ownerId", "string | undefined", "Owner to show; empty = the signed-in user."),
    ("labelId", "string | undefined", "Label filter."), ("status", "TaskStatus | undefined", "Not done / Done filter.")])
DTO("CreateTaskRequest", "Body of POST /api/tasks.", [
    ("title", "string", "Required (BR-12)."), ("notes", "string | null", "Optional notes."),
    ("dueDate", "string", "Due day yyyy-MM-dd in the owner's zone."), ("isAllDay", "boolean", "All-day or timed."),
    ("startTime", "string | null", "HH:mm in the owner's zone when not all-day."),
    ("endTime", "string | null", "HH:mm, after startTime (BR-12)."),
    ("leadMinutes", "number | null", "Reminder lead time; null = none."),
    ("recurrence", "RecurrenceRule | null", "Repeat type, end date or count (BR-13)."),
    ("priority", "Priority", "High, medium or low."), ("labelId", "string | null", "At most one label."),
    ("isPrivate", "boolean", "Hidden from the partner."), ("subtasks", "string[]", "Sub-task names.")])
DTO("UpdateTaskRequest", "Body of PATCH /api/tasks/{id}.", [
    ("fields", "Partial<CreateTaskRequest>", "Changed fields only."),
    ("scope", "'this' | 'series'", "For a recurring task: this occurrence or every not-done occurrence."),
    ("subtasks", "SubtaskInput[] | undefined", "New list of sub-tasks with id, title, isDone, position.")])
DTO("ToggleSubtaskRequest", "Body of PATCH /api/tasks/{taskId}/subtasks/{subtaskId}.", [
    ("isDone", "boolean", "New state of the checklist item.")])
DTO("TaskDto", "A task returned to the client. Times are UTC ISO strings.", [
    ("id", "string", "Task id."), ("ownerId", "string", "Owner."), ("title", "string", "Title."),
    ("notes", "string | null", "Notes."), ("dueDate", "string", "Due day."), ("isAllDay", "boolean", "All-day flag."),
    ("startAt", "string | null", "Start (UTC)."), ("endAt", "string | null", "End (UTC)."),
    ("leadMinutes", "number | null", "Lead time."), ("priority", "Priority", "Priority."),
    ("status", "TaskStatus", "Todo or done."), ("isPrivate", "boolean", "Private flag (own tasks only)."),
    ("isOnTime", "boolean | null", "On-time flag when done."), ("label", "LabelDto | null", "Label."),
    ("seriesId", "string | null", "Series of a recurring task."), ("subtasks", "SubtaskDto[]", "Checklist."),
    ("focusSeconds", "number", "Focus time."), ("ownerTimeZone", "string", "Zone used to show the time.")])
DTO("SubtaskDto", "A checklist item.", [
    ("id", "string", "Item id."), ("title", "string", "Name."), ("isDone", "boolean", "Ticked."), ("position", "number", "Order.")])
DTO("TaskGroupsDto", "Response of the task list.", [
    ("overdue", "TaskDto[]", "Not done, due before today."), ("today", "TaskDto[]", "Due today."),
    ("upcoming", "TaskDto[]", "Due after today."), ("progress", "{ done: number; total: number }", "x/y card of today."),
    ("readOnly", "boolean", "True when the viewer is not the owner.")])
DTO("CompleteTaskResultDto", "Response of completing a task.", [
    ("task", "TaskDto", "The completed task."), ("nextOccurrence", "TaskDto | null", "Created occurrence, if any.")])
DTO("SearchQuery", "Query of the search screen.", [
    ("keyword", "string", "Text typed, any accents or case."), ("ownerId", "string | undefined", "Owner (OI-05)."),
    ("status", "TaskStatus | undefined", "Filter."), ("labelId", "string | undefined", "Filter.")])
DTO("LabelRequest", "Body of label create and update.", [
    ("name", "string", "Required (MSG02)."), ("color", "string", "Colour key.")])
DTO("LabelDto", "A label.", [("id", "string", "Label id."), ("name", "string", "Name."), ("color", "string", "Colour key.")])
DTO("CalendarQuery", "Range of the calendar.", [
    ("ownerId", "string | undefined", "Owner."), ("from", "string", "First day."), ("to", "string", "Last day.")])
DTO("DayQuery", "Selected day of the calendar.", [("ownerId", "string | undefined", "Owner."), ("date", "string", "Day.")])
DTO("CalendarDayDto", "One day of the month or week.", [("date", "string", "Day."), ("taskCount", "number", "Tasks on the day (dot).")])
DTO("DayScheduleDto", "Schedule of one day.", [
    ("date", "string", "Day."), ("allDay", "TaskDto[]", "All-day tasks."), ("timed", "TaskDto[]", "Tasks with times, in the hour strip.")])
DTO("PushSubscriptionRequest", "Body of device registration.", [
    ("endpoint", "string", "Push service URL."), ("keys", "{ p256dh: string; auth: string }", "Subscription keys."),
    ("userAgent", "string", "Device description.")])
DTO("PushPayloadDto", "Content of a push message.", [
    ("title", "string", "Notification title (MSG08 / MSG09 / MSG10)."), ("body", "string", "Text."),
    ("url", "string", "Page to open on click, e.g. /tasks/{id}."), ("tag", "string", "Groups repeated notifications.")])
DTO("DispatchResultDto", "Result of one job run.", [
    ("remindersSent", "number", "Reminders sent."), ("sessionsNotified", "number", "Time-up notices sent."),
    ("subscriptionsRemoved", "number", "Devices removed after 404/410.")])
DTO("StartTimerRequest", "Body of POST /api/timer/sessions.", [
    ("type", "SessionType", "Focus, short break, long break or custom."),
    ("minutes", "number", "1 to 180 (MSG19)."), ("taskId", "string | null", "Optional linked task.")])
DTO("TimerSessionDto", "A timer session.", [
    ("id", "string", "Session id."), ("type", "SessionType", "Type."), ("startedAt", "string", "Start (UTC)."),
    ("endsAt", "string", "Planned end (UTC)."), ("status", "SessionStatus", "State."), ("task", "TaskRefDto | null", "Linked task.")])
DTO("FocusHistoryQuery", "Query of the focus history.", [
    ("ownerId", "string | undefined", "Owner."), ("period", "'day' | 'week' | 'month'", "Grouping."), ("date", "string", "Reference day.")])
DTO("FocusHistoryDto", "Focus history.", [
    ("tiles", "SummaryTileDto[]", "Three summary tiles (OI-10)."), ("groups", "SessionGroupDto[]", "Sessions grouped by period.")])
DTO("HabitQuery", "Filter of the habit list.", [
    ("ownerId", "string | undefined", "Owner."), ("date", "string", "Day shown, normally today."), ("archived", "boolean", "Show the archive.")])
DTO("HabitRequest", "Body of habit create and update.", [
    ("name", "string", "Required (MSG02)."), ("icon", "string", "Icon key."), ("color", "string", "Colour key."),
    ("weekdays", "number[]", "Applicable weekdays."), ("dailyTarget", "number", "Positive whole number."),
    ("unit", "string | null", "Unit."), ("reminderTime", "string | null", "HH:mm."), ("startDate", "string", "First day.")])
DTO("CheckInRequest", "Body of a check-in.", [
    ("date", "string", "Day in the owner's zone; today or a past day (BR-30)."), ("delta", "number", "+1 to add a check, -1 to remove one.")])
DTO("HabitDto", "A habit card.", [
    ("id", "string", "Habit id."), ("name", "string", "Name."), ("icon", "string", "Icon."), ("color", "string", "Colour."),
    ("todayCount", "number", "Checks of the day."), ("dailyTarget", "number", "Target."), ("isDoneToday", "boolean", "count >= target (BR-27)."),
    ("currentStreak", "number", "Current streak."), ("longestStreak", "number", "Longest streak."), ("isArchived", "boolean", "Archived.")])
DTO("HabitDetailDto", "Habit details.", [
    ("habit", "HabitDto", "Card data."), ("completionRate", "number", "% hoàn thành (OI-12)."),
    ("monthLogs", "HabitLogDto[]", "Logs of the month shown."), ("weeklyChart", "number[]", "Done days of the last 4 weeks.")])
DTO("StatisticsQuery", "Query of statistics.", [
    ("ownerId", "string | undefined", "Owner."), ("period", "'7d' | 'month' | 'year'", "Period (BR-33).")])
DTO("StatisticsDto", "Statistics of one person.", [
    ("completed", "number", "Tasks completed."), ("completedChange", "number", "Change against the previous period."),
    ("onTimeRate", "number", "% on time."), ("dayStreak", "number", "Consecutive days with a completed task (BR-32)."),
    ("focusMinutes", "number", "Focus time."), ("bars", "BarDto[]", "Bar chart (OI-13)."), ("byLabel", "LabelStatDto[]", "Label breakdown.")])
DTO("CompareDto", "Compare mode.", [("me", "StatisticsDto", "Signed-in user."), ("partner", "StatisticsDto", "Partner, without private tasks.")])
DTO("SettingsRequest", "Body of PATCH /api/settings; every field optional.", [
    ("theme", "ThemeMode", "Theme."), ("accentColor", "string", "Accent colour."), ("weekStart", "number", "First day of week."),
    ("timeZone", "string", "IANA zone."), ("defaultLeadMinutes", "number | null", "Default lead time."),
    ("allDayReminderTime", "string", "HH:mm."), ("pomodoroMinutes", "number", "Focus."), ("shortBreakMinutes", "number", "Short break."),
    ("longBreakMinutes", "number", "Long break."), ("autoStartNext", "boolean", "Auto-start.")])
DTO("SettingsDto", "Settings of the signed-in user.", [("settings", "Settings", "All setting values."), ("timeZone", "string", "IANA zone.")])
DTO("ExportDataDto", "Own data of the requester.", [
    ("exportedAt", "string", "Export time."), ("tasks", "TaskDto[]", "Tasks with sub-tasks."), ("labels", "LabelDto[]", "Labels."),
    ("timerSessions", "TimerSessionDto[]", "Sessions."), ("habits", "HabitDto[]", "Habits."), ("habitLogs", "HabitLogDto[]", "Logs."),
    ("settings", "SettingsDto", "Settings.")])
DTO("AccessContext", "Result of resolving who is viewing whose data (server-side).", [
    ("viewerId", "string", "Signed-in user."), ("ownerId", "string", "Owner of the data."),
    ("ownerTimeZone", "string", "Zone used for 'today'."), ("viewerTimeZone", "string", "Zone used to show times."),
    ("readOnly", "boolean", "True when viewer != owner.")])

# ---------------------------------------------------------------- Shared / Persistence (for architecture text only)
SHARED = [
    ("SupabaseDb", "Persistence", "Typed supabase-js client created per request with the caller's JWT (createServerClient of @supabase/ssr); a service-role variant is used only by the job."),
    ("TimeZoneUtil", "Shared", "Converts between UTC and an IANA zone, computes 'today' of a zone (date-fns-tz)."),
    ("DiacriticUtil", "Shared", "Removes Vietnamese diacritics and lowercases text (đ to d) (BR-35)."),
    ("ApiClient", "Client UI", "Wraps fetch('/api/...'), adds JSON handling and maps ApiError to messages."),
    ("Schemas", "Shared", "Zod schemas of every request DTO, used by the forms and by the controllers."),
    ("Messages", "Shared", "Vietnamese texts of MSG01 to MSG21."),
    ("AppErrors", "Shared", "ValidationError (400), UnauthorizedError (401), ForbiddenError (403), NotFoundError (404)."),
    ("VapidSettings / AppSettings", "Shared", "Typed environment values: VAPID keys, allowed emails, job secret, Supabase URL and keys."),
    ("OfflineStore", "Client UI", "IndexedDB store (idb) that persists the TanStack Query cache for offline reading."),
]

# every controller reads the signed-in user through AuthService
for _c in CLASSES.values():
    if _c["kind"] == "controller" and _c["name"] != "AuthController" and not any(a[2] == "AuthService" for a in _c["attrs"]):
        _c["attrs"].insert(0, svc("AuthService"))
