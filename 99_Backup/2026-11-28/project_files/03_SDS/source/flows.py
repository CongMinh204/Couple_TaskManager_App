# Detailed design flows: one class diagram and one sequence diagram per flow.
# participants: (kind, alias, label) kind in actor|boundary|control|service|entity|ext|extactor

FEATURES = [
    ("account", "Account"), ("tasks", "Tasks"), ("labels", "Labels"), ("calendar", "Calendar"),
    ("reminders", "Reminders"), ("timer", "Timer"), ("habits", "Habits"), ("statistics", "Statistics"),
    ("settings", "Settings"), ("offline", "Offline and Export"),
]

OWNER = ("actor", "Owner", "Owner")
FLOWS = []

def F(feature, title, ucs, desc, parts, body):
    FLOWS.append(dict(feature=feature, title=title, ucs=ucs, desc=desc, parts=parts, body=body.strip("\n")))

AUTH = """{c} -> AuthService : getCurrentUser()
activate AuthService
AuthService --> {c} : user
deactivate AuthService"""

def auth(c):
    return AUTH.format(c=c)

def access(c):
    return auth(c) + f"""
{c} -> ProfileService : resolveAccess(user.id, query.ownerId)
activate ProfileService
ProfileService -> User : select({{id in [viewerId, ownerId]}})
activate User
User --> ProfileService : users
deactivate User
ProfileService --> {c} : access
deactivate ProfileService"""

# ======================================================================== ACCOUNT
F("account", "Sign in with Google", ["UC-01"],
  "The person taps the Google button. Supabase Auth runs the OAuth flow with Google and redirects to /auth/callback. AuthController exchanges the code for a session, rejects any email outside the allow list (MSG01) and, on the first sign-in, creates the profile and the default settings (BR-01, BR-02).",
  [OWNER, ("boundary", "LoginView", ""), ("boundary", "AppShellView", ""), ("control", "AuthController", ""),
   ("service", "AuthService", ""), ("service", "ProfileService", ""), ("entity", "User", ""), ("entity", "Settings", ""),
   ("ext", "SupabaseAuth", "Supabase Auth"), ("extactor", "Google", "Google OAuth")],
  """
Owner -> LoginView : clickSignInWithGoogle()
activate LoginView
LoginView -> SupabaseAuth : signInWithOAuth("google")
SupabaseAuth -> Google : redirect to consent screen
Google --> SupabaseAuth : authorization code
SupabaseAuth -> AuthController : handleCallback(request)  (redirect /auth/callback?code)
deactivate LoginView
activate AuthController
AuthController -> AuthService : exchangeCode(code)
activate AuthService
AuthService -> SupabaseAuth : exchangeCodeForSession(code)
SupabaseAuth --> AuthService : session + email
AuthService --> AuthController : authUser
deactivate AuthService
AuthController -> AuthService : isAllowed(authUser.email)
activate AuthService
AuthService --> AuthController : allowed
deactivate AuthService
alt email not in the allow list
  AuthController -> AuthService : signOut()
  activate AuthService
  AuthService --> AuthController : done
  deactivate AuthService
  AuthController --> LoginView : redirect /login?error=MSG01
  activate LoginView
  LoginView -> LoginView : showError("MSG01")
  deactivate LoginView
else allowed
  AuthController -> ProfileService : bootstrapProfile(authUser)
  activate ProfileService
  ProfileService -> User : select({id})
  activate User
  User --> ProfileService : rows
  deactivate User
  opt first sign-in
    ProfileService -> User : insert(profile)
    activate User
    User --> ProfileService : user
    deactivate User
    ProfileService -> Settings : insert(defaults)
    activate Settings
    Settings --> ProfileService : settings
    deactivate Settings
  end
  ProfileService --> AuthController : user
  deactivate ProfileService
  AuthController --> AppShellView : redirect /tasks (session cookie set)
end
deactivate AuthController
opt signed in
  AppShellView -> AuthController : getSession()
  activate AuthController
  AuthController --> AppShellView : 200 ApiResponse<SessionUserDto>
  deactivate AuthController
end
""")

F("account", "Sign out", ["UC-02"],
  "Signing out removes this device's push registration, so the device stops receiving reminders, then ends the Supabase session and clears the cached data of the device.",
  [OWNER, ("boundary", "SettingsView", ""), ("control", "PushController", ""), ("control", "AuthController", ""),
   ("service", "PushService", ""), ("service", "AuthService", ""), ("entity", "PushSubscription", ""), ("ext", "SupabaseAuth", "Supabase Auth")],
  """
Owner -> SettingsView : clickSignOut()
activate SettingsView
opt this device receives notifications
  SettingsView -> PushController : unsubscribe(endpoint)
  activate PushController
  PushController -> PushService : removeSubscription(userId, endpoint)
  activate PushService
  PushService -> PushSubscription : delete({user_id, endpoint})
  activate PushSubscription
  PushSubscription --> PushService : 1
  deactivate PushSubscription
  PushService --> PushController : done
  deactivate PushService
  PushController --> SettingsView : 204
  deactivate PushController
end
SettingsView -> AuthController : signOut()
activate AuthController
AuthController -> AuthService : signOut()
activate AuthService
AuthService -> SupabaseAuth : signOut()
SupabaseAuth --> AuthService : ok
AuthService --> AuthController : cookies cleared
deactivate AuthService
AuthController --> SettingsView : 200
deactivate AuthController
SettingsView -> SettingsView : clear query cache and OfflineStore
SettingsView --> Owner : Login screen
deactivate SettingsView
""")

F("account", "Switch to partner view", ["UC-03"],
  "Every read endpoint accepts an optional ownerId. ProfileService resolves an AccessContext: the owner, the owner's and viewer's time zones, and readOnly = viewer is not the owner. RLS returns only the partner's non-private tasks (BR-04, BR-05). The view hides write controls, and any write still sent is refused with MSG18.",
  [OWNER, ("boundary", "AppShellView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "ProfileService", ""), ("service", "TaskService", ""), ("entity", "User", ""), ("entity", "Task", "")],
  """
Owner -> AppShellView : switchPerson("partner")
activate AppShellView
AppShellView -> TaskController : getTasks({ownerId: partnerId})
activate TaskController
""" + access("TaskController") + """
TaskController -> TaskService : listTasks(access, query)
activate TaskService
TaskService -> Task : select({owner_id: partnerId})
activate Task
note right of Task : RLS: rows with is_private = true\\nare never returned to the partner
Task --> TaskService : tasks
deactivate Task
TaskService -> TaskService : group by today of the owner,\\nconvert times to the viewer's zone
TaskService --> TaskController : groups (readOnly = true)
deactivate TaskService
TaskController --> AppShellView : 200 ApiResponse<TaskGroupsDto>
deactivate TaskController
AppShellView -> AppShellView : renderReadOnly(true)
AppShellView --> Owner : partner's tasks, read-only
deactivate AppShellView
opt a write request is still sent
  AppShellView -> TaskController : completeTask(id)
  activate TaskController
  TaskController -> TaskService : completeTask(user.id, id)
  activate TaskService
  TaskService -> Task : select({id, owner_id: user.id})
  activate Task
  Task --> TaskService : no row
  deactivate Task
  TaskService --> TaskController : ForbiddenError
  deactivate TaskService
  TaskController --> AppShellView : 403 MSG18
  deactivate TaskController
end
""")

# ======================================================================== TASKS
F("tasks", "View task list and task details", ["UC-04", "UC-09"],
  "The Tasks tab loads the groups Overdue, Today and Upcoming computed with 'today' in the owner's time zone (BR-11). Opening a task loads its details with sub-tasks and focus time. The data is cached on the device by TanStack Query and persisted to IndexedDB for offline reading.",
  [OWNER, ("boundary", "TodayView", ""), ("boundary", "TaskDetailView", ""), ("control", "TaskController", ""),
   ("service", "AuthService", ""), ("service", "ProfileService", ""), ("service", "TaskService", ""),
   ("entity", "User", ""), ("entity", "Task", ""), ("entity", "Subtask", "")],
  """
Owner -> TodayView : open(ownerId)
activate TodayView
TodayView -> TaskController : getTasks(query)
activate TaskController
""" + access("TaskController") + """
TaskController -> TaskService : listTasks(access, query)
activate TaskService
TaskService -> Task : select({owner_id, status, label_id})
activate Task
Task --> TaskService : tasks
deactivate Task
TaskService -> Subtask : select({task_id in ids})
activate Subtask
Subtask --> TaskService : subtasks
deactivate Subtask
TaskService -> TaskService : split into overdue / today / upcoming,\\ncount progress x/y
TaskService --> TaskController : TaskGroupsDto
deactivate TaskService
TaskController --> TodayView : 200 ApiResponse<TaskGroupsDto>
deactivate TaskController
TodayView --> Owner : groups and progress card
deactivate TodayView
Owner -> TaskDetailView : open(taskId)
activate TaskDetailView
TaskDetailView -> TaskController : getTask(id)
activate TaskController
""" + access("TaskController") + """
TaskController -> TaskService : getTask(access, id)
activate TaskService
TaskService -> Task : select({id})
activate Task
Task --> TaskService : task
deactivate Task
TaskService -> Subtask : select({task_id})
activate Subtask
Subtask --> TaskService : subtasks
deactivate Subtask
TaskService --> TaskController : TaskDto
deactivate TaskService
alt task not found (deleted or private)
  TaskController --> TaskDetailView : 404
else found
  TaskController --> TaskDetailView : 200 ApiResponse<TaskDto>
end
deactivate TaskController
TaskDetailView --> Owner : details, sub-tasks, focus time
deactivate TaskDetailView
""")

F("tasks", "Create task", ["UC-05", "UC-17"],
  "The form is validated on the device and again by the controller with the same Zod schema (MSG02, MSG03). Times typed in the owner's time zone are stored in UTC. A recurring task saves its rule first. The reminder is computed from the start time, or from the all-day reminder time for all-day tasks (BR-21). From the Calendar the form opens with the selected day (UC-17).",
  [OWNER, ("boundary", "TaskFormView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "TaskService", ""), ("service", "RecurrenceService", ""), ("service", "SearchService", ""), ("service", "ReminderService", ""),
   ("entity", "User", ""), ("entity", "Recurrence", ""), ("entity", "Task", ""), ("entity", "Subtask", ""), ("entity", "Settings", ""), ("entity", "Reminder", "")],
  """
Owner -> TaskFormView : open(date)
activate TaskFormView
Owner -> TaskFormView : submit(form)
TaskFormView -> TaskFormView : validate (MSG02, MSG03)
alt device is offline
  TaskFormView --> Owner : toast MSG04
else online
  TaskFormView -> TaskController : createTask(body)
  activate TaskController
""" + auth("TaskController") + """
  TaskController -> TaskService : createTask(user.id, req)
  activate TaskService
  TaskService -> User : select({id})
  activate User
  User --> TaskService : owner (time zone)
  deactivate User
  TaskService -> TaskService : convert times to UTC
  opt req.recurrence != null
    TaskService -> RecurrenceService : createSeries(userId, rule)
    activate RecurrenceService
    RecurrenceService -> Recurrence : insert(rule)
    activate Recurrence
    Recurrence --> RecurrenceService : series
    deactivate Recurrence
    RecurrenceService --> TaskService : series
    deactivate RecurrenceService
  end
  TaskService -> SearchService : buildSearchText(task, labelName, subtasks)
  activate SearchService
  SearchService --> TaskService : searchText
  deactivate SearchService
  TaskService -> Task : insert(row)
  activate Task
  Task --> TaskService : task
  deactivate Task
  TaskService -> Subtask : insert(rows)
  activate Subtask
  Subtask --> TaskService : subtasks
  deactivate Subtask
  TaskService -> ReminderService : replaceForTask(task)
  activate ReminderService
  ReminderService -> Settings : select({user_id})
  activate Settings
  Settings --> ReminderService : settings
  deactivate Settings
  ReminderService -> ReminderService : computeRemindAt(task, settings, timeZone)
  opt remindAt != null
    ReminderService -> Reminder : insert({task_id, remind_at})
    activate Reminder
    Reminder --> ReminderService : reminder
    deactivate Reminder
  end
  ReminderService --> TaskService : done
  deactivate ReminderService
  TaskService --> TaskController : TaskDto
  deactivate TaskService
  TaskController --> TaskFormView : 201 ApiResponse<TaskDto>
  deactivate TaskController
  TaskFormView --> Owner : form closes, list refreshed
end
deactivate TaskFormView
""")

F("tasks", "Edit task", ["UC-06"],
  "Editing uses the same form. For a recurring task the person chooses 'Chỉ lần này' or 'Cả chuỗi'. Every change replaces the unsent reminders of the changed tasks with the newly computed ones (BR-22).",
  [OWNER, ("boundary", "TaskFormView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "TaskService", ""), ("service", "RecurrenceService", ""), ("service", "ReminderService", ""),
   ("entity", "Task", ""), ("entity", "Subtask", ""), ("entity", "Reminder", "")],
  """
Owner -> TaskFormView : open(taskId)
activate TaskFormView
note right of TaskFormView : the task is loaded as in\\n"View task list and task details"
Owner -> TaskFormView : submit(form)
opt task belongs to a series
  TaskFormView --> Owner : ask scope
  Owner -> TaskFormView : chooseEditScope(scope)
end
TaskFormView -> TaskController : updateTask(id, body)
activate TaskController
""" + auth("TaskController") + """
TaskController -> TaskService : updateTask(user.id, id, req)
activate TaskService
TaskService -> Task : select({id, owner_id: userId})
activate Task
Task --> TaskService : task
deactivate Task
alt no row (not the owner)
  TaskService --> TaskController : ForbiddenError
  TaskController --> TaskFormView : 403 MSG18
else scope = series
  TaskService -> RecurrenceService : updateSeries(seriesId, patch)
  activate RecurrenceService
  RecurrenceService -> Task : update({series_id, status: todo}, patch)
  activate Task
  Task --> RecurrenceService : tasks
  deactivate Task
  RecurrenceService --> TaskService : done
  deactivate RecurrenceService
else scope = this or single task
  TaskService -> Task : update({id}, patch)
  activate Task
  Task --> TaskService : task
  deactivate Task
  TaskService -> Subtask : delete({task_id}) then insert(rows)
  activate Subtask
  Subtask --> TaskService : subtasks
  deactivate Subtask
end
loop each changed task
  TaskService -> ReminderService : replaceForTask(task)
  activate ReminderService
  ReminderService -> Reminder : delete({task_id, sent_at: null})
  activate Reminder
  Reminder --> ReminderService : n
  deactivate Reminder
  ReminderService -> ReminderService : computeRemindAt(task, settings, timeZone)
  ReminderService -> Reminder : insert({task_id, remind_at})
  activate Reminder
  Reminder --> ReminderService : reminder
  deactivate Reminder
  ReminderService --> TaskService : done
  deactivate ReminderService
end
TaskService --> TaskController : TaskDto
deactivate TaskService
TaskController --> TaskFormView : 200 ApiResponse<TaskDto>
deactivate TaskController
TaskFormView --> Owner : updated task
deactivate TaskFormView
""")

F("tasks", "Complete task", ["UC-07"],
  "Ticking a task updates the screen at once (optimistic update) and rolls back if the request fails. The server sets Done, the completion time and the on-time flag in the owner's time zone (BR-19). For a recurring task the next occurrence is created with sub-tasks unticked and its own reminder (BR-13, BR-14, BR-15).",
  [OWNER, ("boundary", "TodayView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "TaskService", ""), ("service", "RecurrenceService", ""), ("service", "ReminderService", ""),
   ("entity", "User", ""), ("entity", "Task", ""), ("entity", "Recurrence", ""), ("entity", "Subtask", "")],
  """
Owner -> TodayView : tickTask(taskId)
activate TodayView
TodayView -> TodayView : optimistic update (task shown as done)
TodayView -> TaskController : completeTask(id)
activate TaskController
""" + auth("TaskController") + """
TaskController -> TaskService : completeTask(user.id, id)
activate TaskService
TaskService -> Task : select({id, owner_id: userId})
activate Task
Task --> TaskService : task
deactivate Task
TaskService -> User : select({id: userId})
activate User
User --> TaskService : owner (time zone)
deactivate User
TaskService -> TaskService : isOnTime(now, task.dueDate, timeZone)
TaskService -> Task : update({id}, {status: done, completedAt, isOnTime})
activate Task
Task --> TaskService : task
deactivate Task
TaskService -> ReminderService : deleteForTasks([id])
activate ReminderService
ReminderService --> TaskService : done
deactivate ReminderService
opt task.seriesId != null
  TaskService -> RecurrenceService : createNextOccurrence(task)
  activate RecurrenceService
  RecurrenceService -> Recurrence : select({id: seriesId})
  activate Recurrence
  Recurrence --> RecurrenceService : series
  deactivate Recurrence
  RecurrenceService -> RecurrenceService : nextDueDate(series, task.dueDate)
  alt series has ended (end date or count reached)
    RecurrenceService --> TaskService : null
  else
    RecurrenceService -> Task : insert(next occurrence)
    activate Task
    Task --> RecurrenceService : next
    deactivate Task
    RecurrenceService -> Subtask : select({task_id}) then insert(unticked copies)
    activate Subtask
    Subtask --> RecurrenceService : subtasks
    deactivate Subtask
    RecurrenceService -> Recurrence : update({id}, {occurrenceCount + 1})
    activate Recurrence
    Recurrence --> RecurrenceService : series
    deactivate Recurrence
    RecurrenceService --> TaskService : next
  end
  deactivate RecurrenceService
  opt next != null
    TaskService -> ReminderService : replaceForTask(next)
    activate ReminderService
    ReminderService --> TaskService : done
    deactivate ReminderService
  end
end
TaskService --> TaskController : CompleteTaskResultDto
deactivate TaskService
alt success
  TaskController --> TodayView : 200 ApiResponse<CompleteTaskResultDto>
else error
  TaskController --> TodayView : 4xx / 5xx
  TodayView -> TodayView : roll back the optimistic update
end
deactivate TaskController
TodayView --> Owner : task done, next occurrence in Upcoming
deactivate TodayView
""")

F("tasks", "Delete task with Undo", ["UC-08"],
  "Deleting hides the task at once and shows the Undo bar (MSG07) for about 5 seconds; the request is sent only after the bar closes (BR-17). For a recurring task the person chooses the scope (MSG06, BR-18). Deleting only this occurrence creates the next occurrence first, so the series continues; deleting the series removes every not-done occurrence and ends the rule.",
  [OWNER, ("boundary", "TodayView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "TaskService", ""), ("service", "RecurrenceService", ""), ("service", "ReminderService", ""),
   ("entity", "Task", ""), ("entity", "Recurrence", "")],
  """
Owner -> TodayView : swipeToDelete(taskId)
activate TodayView
opt recurring task
  TodayView --> Owner : dialog MSG06
  Owner -> TodayView : chooseDeleteScope(scope)
end
TodayView -> TodayView : hide task, show Undo bar MSG07 (5 s)
alt Undo tapped within 5 s
  Owner -> TodayView : clickUndo()
  TodayView -> TodayView : show the task again (no request sent)
else Undo bar closed
  TodayView -> TaskController : deleteTask(id, scope)
  activate TaskController
""" + auth("TaskController") + """
  TaskController -> TaskService : deleteTask(user.id, id, scope)
  activate TaskService
  TaskService -> Task : select({id, owner_id: userId})
  activate Task
  Task --> TaskService : task
  deactivate Task
  alt scope = series
    TaskService -> RecurrenceService : deleteSeries(seriesId)
    activate RecurrenceService
    RecurrenceService -> Task : select({series_id, status: todo})
    activate Task
    Task --> RecurrenceService : ids
    deactivate Task
    RecurrenceService -> ReminderService : deleteForTasks(ids)
    activate ReminderService
    ReminderService --> RecurrenceService : done
    deactivate ReminderService
    RecurrenceService -> Task : delete({id in ids})
    activate Task
    Task --> RecurrenceService : n
    deactivate Task
    RecurrenceService -> Recurrence : update({id}, {endDate: today})
    activate Recurrence
    Recurrence --> RecurrenceService : series
    deactivate Recurrence
    RecurrenceService --> TaskService : done
    deactivate RecurrenceService
  else scope = this
    opt task.seriesId != null
      TaskService -> RecurrenceService : createNextOccurrence(task)
      activate RecurrenceService
      RecurrenceService --> TaskService : next
      deactivate RecurrenceService
    end
    TaskService -> ReminderService : deleteForTasks([id])
    activate ReminderService
    ReminderService --> TaskService : done
    deactivate ReminderService
    TaskService -> Task : delete({id})
    activate Task
    note right of Task : sub-tasks are deleted by\\nON DELETE CASCADE
    Task --> TaskService : 1
    deactivate Task
  end
  TaskService --> TaskController : done
  deactivate TaskService
  TaskController --> TodayView : 204
  deactivate TaskController
end
deactivate TodayView
""")

F("tasks", "Tick sub-task", ["UC-10"],
  "A sub-task is only a checklist item. Ticking it never completes the parent task (BR-16). The update is refused for the partner (RLS and MSG18).",
  [OWNER, ("boundary", "TaskDetailView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "TaskService", ""), ("entity", "Subtask", "")],
  """
Owner -> TaskDetailView : tickSubtask(subtaskId, isDone)
activate TaskDetailView
TaskDetailView -> TaskDetailView : optimistic update
TaskDetailView -> TaskController : toggleSubtask(taskId, subtaskId, body)
activate TaskController
""" + auth("TaskController") + """
TaskController -> TaskService : toggleSubtask(user.id, subtaskId, body.isDone)
activate TaskService
TaskService -> Subtask : update({id: subtaskId}, {isDone})
activate Subtask
note right of Subtask : RLS: only rows whose task\\nis owned by the user
Subtask --> TaskService : rows
deactivate Subtask
alt no row updated
  TaskService --> TaskController : ForbiddenError
  TaskController --> TaskDetailView : 403 MSG18
  TaskDetailView -> TaskDetailView : roll back
else updated
  TaskService --> TaskController : SubtaskDto
  TaskController --> TaskDetailView : 200 ApiResponse<SubtaskDto>
end
deactivate TaskService
deactivate TaskController
TaskDetailView --> Owner : item ticked (parent unchanged)
deactivate TaskDetailView
""")

F("tasks", "Search tasks", ["UC-11"],
  "The keyword is normalized (Vietnamese diacritics removed, lower case, đ to d) and matched against tasks.search_text, which already holds the normalized title, notes, label name and sub-tasks (BR-35). A trigram index keeps the search fast. Recent searches are kept on the device only.",
  [OWNER, ("boundary", "SearchView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "ProfileService", ""), ("service", "SearchService", ""), ("entity", "User", ""), ("entity", "Task", "")],
  """
Owner -> SearchView : typeKeyword(keyword)
activate SearchView
SearchView -> SearchView : wait 300 ms, save to recent searches
opt filters
  Owner -> SearchView : applyFilter(status, labelId)
end
SearchView -> TaskController : searchTasks(query)
activate TaskController
""" + access("TaskController") + """
TaskController -> SearchService : search(access, query)
activate SearchService
SearchService -> SearchService : normalize keyword (DiacriticUtil)
SearchService -> Task : select({owner_id, search_text ilike %keyword%, status, label_id})
activate Task
Task --> SearchService : tasks
deactivate Task
SearchService --> TaskController : TaskDto[]
deactivate SearchService
TaskController --> SearchView : 200 ApiResponse<TaskDto[]>
deactivate TaskController
alt no result
  SearchView --> Owner : MSG12
else
  SearchView --> Owner : result list
end
deactivate SearchView
""")

# ======================================================================== LABELS
F("labels", "Manage labels", ["UC-12", "UC-13", "UC-14"],
  "Adding, editing and deleting a label follow the same path through LabelController and LabelService. Names are unique within one person's set (BR-06). When a label is deleted, tasks that use it get no label (pending open issue OI-01).",
  [OWNER, ("boundary", "LabelManagementView", ""), ("control", "LabelController", ""), ("service", "AuthService", ""),
   ("service", "LabelService", ""), ("entity", "Label", ""), ("entity", "Task", "")],
  """
Owner -> LabelManagementView : open()
activate LabelManagementView
LabelManagementView -> LabelController : getLabels(ownerId)
activate LabelController
""" + auth("LabelController") + """
LabelController -> LabelService : listLabels(user.id)
activate LabelService
LabelService -> Label : select({owner_id})
activate Label
Label --> LabelService : labels
deactivate Label
LabelService --> LabelController : LabelDto[]
deactivate LabelService
LabelController --> LabelManagementView : 200 ApiResponse<LabelDto[]>
deactivate LabelController
deactivate LabelManagementView
group Add label (UC-12)
Owner -> LabelManagementView : addLabel(name, color)
activate LabelManagementView
LabelManagementView -> LabelController : createLabel(body)
activate LabelController
LabelController -> LabelService : createLabel(user.id, req)
activate LabelService
LabelService -> Label : insert({owner_id, name, color})
activate Label
Label --> LabelService : label
deactivate Label
LabelService --> LabelController : LabelDto
deactivate LabelService
LabelController --> LabelManagementView : 201 ApiResponse<LabelDto>
deactivate LabelController
deactivate LabelManagementView
end
group Edit label (UC-13)
Owner -> LabelManagementView : editLabel(labelId, name, color)
activate LabelManagementView
LabelManagementView -> LabelController : updateLabel(id, body)
activate LabelController
LabelController -> LabelService : updateLabel(user.id, id, req)
activate LabelService
LabelService -> Label : update({id, owner_id}, {name, color})
activate Label
Label --> LabelService : label
deactivate Label
LabelService --> LabelController : LabelDto
deactivate LabelService
LabelController --> LabelManagementView : 200 ApiResponse<LabelDto>
deactivate LabelController
deactivate LabelManagementView
end
group Delete label (UC-14)
Owner -> LabelManagementView : deleteLabel(labelId)
activate LabelManagementView
LabelManagementView --> Owner : confirm MSG15
Owner -> LabelManagementView : confirm
LabelManagementView -> LabelController : deleteLabel(id)
activate LabelController
LabelController -> LabelService : deleteLabel(user.id, id)
activate LabelService
LabelService -> Task : update({label_id: id}, {labelId: null})
activate Task
Task --> LabelService : n
deactivate Task
LabelService -> Label : delete({id, owner_id})
activate Label
Label --> LabelService : 1
deactivate Label
LabelService --> LabelController : done
deactivate LabelService
LabelController --> LabelManagementView : 204
deactivate LabelController
deactivate LabelManagementView
end
""")

# ======================================================================== CALENDAR
F("calendar", "View calendar and day schedule", ["UC-15", "UC-16", "UC-17"],
  "The calendar first loads the number of tasks per day for the visible month or week (dots), then the schedule of the selected day. Days are those of the owner; times are shown in the viewer's time zone (BR-08). From an empty own day the person can open the task form with the date filled in.",
  [OWNER, ("boundary", "CalendarView", ""), ("boundary", "TaskFormView", ""), ("control", "CalendarController", ""),
   ("service", "AuthService", ""), ("service", "ProfileService", ""), ("service", "CalendarService", ""),
   ("entity", "User", ""), ("entity", "Task", "")],
  """
Owner -> CalendarView : open(ownerId, "month")
activate CalendarView
CalendarView -> CalendarController : getRange(query)
activate CalendarController
""" + access("CalendarController") + """
CalendarController -> CalendarService : getRange(access, from, to)
activate CalendarService
CalendarService -> Task : select({owner_id, due_date between from and to})
activate Task
Task --> CalendarService : tasks
deactivate Task
CalendarService -> CalendarService : count tasks per day
CalendarService --> CalendarController : CalendarDayDto[]
deactivate CalendarService
CalendarController --> CalendarView : 200 ApiResponse<CalendarDayDto[]>
deactivate CalendarController
Owner -> CalendarView : selectDay(date)
CalendarView -> CalendarController : getDay(query)
activate CalendarController
CalendarController -> CalendarService : getDay(access, date)
activate CalendarService
CalendarService -> Task : select({owner_id, due_date: date})
activate Task
Task --> CalendarService : tasks
deactivate Task
CalendarService -> CalendarService : split all-day / timed,\\nconvert to the viewer's zone
CalendarService --> CalendarController : DayScheduleDto
deactivate CalendarService
CalendarController --> CalendarView : 200 ApiResponse<DayScheduleDto>
deactivate CalendarController
alt no task on the day
  CalendarView --> Owner : MSG20
  opt own calendar
    Owner -> CalendarView : clickAddOnDay(date)
    CalendarView -> TaskFormView : open(date)
    note right of TaskFormView : continues as in "Create task"
  end
else
  CalendarView --> Owner : all-day tasks and hour strip
end
deactivate CalendarView
""")

# ======================================================================== REMINDERS
F("reminders", "Enable notifications on a device", ["UC-18"],
  "The browser asks for permission, then the Service Worker subscribes to the browser's push service with the VAPID public key. The subscription (endpoint and keys) is stored for the signed-in user. On iPhone this works only when the PWA is installed on the home screen (MSG16).",
  [OWNER, ("boundary", "SettingsView", ""), ("boundary", "ServiceWorker", ""), ("control", "PushController", ""),
   ("service", "AuthService", ""), ("service", "PushService", ""), ("entity", "PushSubscription", ""), ("ext", "PushServiceExt", "Browser push service")],
  """
Owner -> SettingsView : toggleNotifications(true)
activate SettingsView
SettingsView -> SettingsView : Notification.requestPermission()
alt permission denied or iPhone app not installed
  SettingsView --> Owner : MSG16
else granted
  SettingsView -> ServiceWorker : subscribePush(vapidPublicKey)
  activate ServiceWorker
  ServiceWorker -> PushServiceExt : pushManager.subscribe()
  PushServiceExt --> ServiceWorker : endpoint + keys
  ServiceWorker --> SettingsView : subscription
  deactivate ServiceWorker
  SettingsView -> PushController : subscribe(body)
  activate PushController
""" + auth("PushController") + """
  PushController -> PushService : saveSubscription(user.id, req)
  activate PushService
  PushService -> PushSubscription : select({endpoint})
  activate PushSubscription
  PushSubscription --> PushService : rows
  deactivate PushSubscription
  alt endpoint already stored
    PushService -> PushSubscription : update({endpoint}, {userId, keys})
  else new device
    PushService -> PushSubscription : insert({user_id, endpoint, keys})
  end
  PushService --> PushController : done
  deactivate PushService
  PushController --> SettingsView : 201
  deactivate PushController
  SettingsView --> Owner : switch on
end
deactivate SettingsView
""")

F("reminders", "Send due reminders and time-up notices", ["UC-19", "UC-22"],
  "pg_cron calls the job endpoint every minute through pg_net with a secret. The job uses the service-role client because it works for both people. It sends every due reminder to all devices of its owner only (BR-20), deletes devices that answer 404 or 410 (BR-23), and completes ended timer sessions with a time-up notice (BR-24). complete() only changes sessions that are still running, so a session completed by the open app is not counted twice.",
  [("extactor", "Cron", "Reminder Scheduler (pg_cron)"), ("control", "JobController", ""), ("service", "ReminderDispatchService", ""),
   ("service", "ReminderService", ""), ("service", "TimerService", ""), ("service", "TaskService", ""), ("service", "PushService", ""),
   ("entity", "Reminder", ""), ("entity", "Task", ""), ("entity", "TimerSession", ""), ("entity", "PushSubscription", ""),
   ("ext", "PushServiceExt", "Browser push service"), ("boundary", "ServiceWorker", "")],
  """
Cron -> JobController : dispatch(request)
activate JobController
JobController -> JobController : check Authorization = jobSecret
alt wrong secret
  JobController --> Cron : 401
else
  JobController -> ReminderDispatchService : dispatch(now)
  activate ReminderDispatchService
  ReminderDispatchService -> ReminderDispatchService : sendDueReminders(now)
  ReminderDispatchService -> Reminder : select({remind_at <= now, sent_at: null})
  activate Reminder
  Reminder --> ReminderDispatchService : reminders (with task or habit)
  deactivate Reminder
  loop each reminder
    ReminderDispatchService -> PushService : sendToUser(ownerId, payload MSG08)
    activate PushService
    PushService -> PushSubscription : select({user_id: ownerId})
    activate PushSubscription
    PushSubscription --> PushService : devices
    deactivate PushSubscription
    loop each device
      PushService -> PushServiceExt : sendNotification(subscription, payload)
      PushServiceExt --> PushService : status
      opt status 404 or 410
        PushService -> PushSubscription : delete({id})
      end
    end
    PushService --> ReminderDispatchService : result
    deactivate PushService
    ReminderDispatchService -> Reminder : update({id}, {sentAt: now})
    opt habit reminder
      ReminderDispatchService -> ReminderService : scheduleNextForHabit(habit)
      activate ReminderService
      ReminderService --> ReminderDispatchService : done
      deactivate ReminderService
    end
  end
  ReminderDispatchService -> ReminderDispatchService : notifyEndedSessions(now)
  ReminderDispatchService -> TimerSession : select({status: running, ends_at <= now})
  activate TimerSession
  TimerSession --> ReminderDispatchService : sessions
  deactivate TimerSession
  loop each ended session
    ReminderDispatchService -> TimerService : complete(sessionId, endsAt)
    activate TimerService
    TimerService -> TimerSession : update({id, status: running}, {status: completed, completedAt})
    activate TimerSession
    TimerSession --> TimerService : session
    deactivate TimerSession
    opt session.taskId != null
      TimerService -> TaskService : addFocusTime(taskId, seconds)
      activate TaskService
      TaskService -> Task : update({id}, {focusSeconds + seconds})
      TaskService --> TimerService : done
      deactivate TaskService
    end
    TimerService --> ReminderDispatchService : session
    deactivate TimerService
    ReminderDispatchService -> PushService : sendToUser(ownerId, payload MSG09 / MSG10)
    activate PushService
    PushService --> ReminderDispatchService : result
    deactivate PushService
    ReminderDispatchService -> TimerSession : update({id}, {notifiedAt: now})
  end
  ReminderDispatchService --> JobController : DispatchResultDto
  deactivate ReminderDispatchService
  JobController --> Cron : 200
end
deactivate JobController
PushServiceExt -> ServiceWorker : onPush(event)
activate ServiceWorker
ServiceWorker -> ServiceWorker : show notification (title, body, url)
deactivate ServiceWorker
""")

F("reminders", "Open task from a notification", ["UC-20"],
  "The notification carries the URL of the task. The Service Worker focuses an open window of the app or opens a new one at that URL; the task details are then loaded as in 'View task list and task details', or from the cache when offline.",
  [OWNER, ("boundary", "ServiceWorker", ""), ("boundary", "TaskDetailView", ""), ("control", "TaskController", ""),
   ("service", "TaskService", "")],
  """
Owner -> ServiceWorker : onNotificationClick(event)
activate ServiceWorker
ServiceWorker -> ServiceWorker : clients.matchAll()
alt a window of the app is open
  ServiceWorker -> ServiceWorker : focus it and navigate to event.url
else
  ServiceWorker -> ServiceWorker : clients.openWindow(event.url)
end
ServiceWorker -> TaskDetailView : open(taskId)
deactivate ServiceWorker
activate TaskDetailView
TaskDetailView -> TaskController : getTask(id)
activate TaskController
TaskController -> TaskService : getTask(access, id)
activate TaskService
TaskService --> TaskController : TaskDto
deactivate TaskService
TaskController --> TaskDetailView : 200 ApiResponse<TaskDto>
deactivate TaskController
TaskDetailView --> Owner : task details
deactivate TaskDetailView
""")

# ======================================================================== TIMER
F("timer", "Run a timer session", ["UC-21", "UC-22", "UC-23"],
  "A session is saved with its start and planned end time; the screen computes the time left from endsAt every second, so the timer survives a closed tab or a locked screen (BR-24). If the app is open at the end it shows MSG11 and completes the session itself; otherwise the every-minute job does it. The stopwatch with laps (UC-23) runs only on the device and is not saved (OI-09).",
  [OWNER, ("boundary", "TimerView", ""), ("control", "TimerController", ""), ("service", "AuthService", ""),
   ("service", "ProfileService", ""), ("service", "TimerService", ""), ("service", "TaskService", ""), ("entity", "User", ""), ("entity", "TimerSession", ""), ("entity", "Task", "")],
  """
Owner -> TimerView : open(ownerId)
activate TimerView
TimerView -> TimerController : getActiveSession(ownerId)
activate TimerController
""" + access("TimerController") + """
TimerController -> TimerService : getActive(access)
activate TimerService
TimerService -> TimerSession : select({owner_id, status: running})
activate TimerSession
TimerSession --> TimerService : session or none
deactivate TimerSession
TimerService --> TimerController : TimerSessionDto | null
deactivate TimerService
TimerController --> TimerView : 200
deactivate TimerController
Owner -> TimerView : clickStart(type, minutes, taskId)
TimerView -> TimerView : validate 1..180 minutes (MSG19)
TimerView -> TimerController : startSession(body)
activate TimerController
TimerController -> TimerService : start(user.id, req)
activate TimerService
TimerService -> TimerSession : update({owner_id, status: running}, {status: stopped})
activate TimerSession
TimerSession --> TimerService : n
deactivate TimerSession
TimerService -> TimerService : endsAt = now + minutes
TimerService -> TimerSession : insert({type, started_at, ends_at, status: running})
activate TimerSession
TimerSession --> TimerService : session
deactivate TimerSession
TimerService --> TimerController : TimerSessionDto
deactivate TimerService
TimerController --> TimerView : 201 ApiResponse<TimerSessionDto>
deactivate TimerController
loop every second while the app is open
  TimerView -> TimerView : tick()  (left = endsAt - now)
end
alt Owner stops early
  Owner -> TimerView : clickStop()
  TimerView -> TimerController : stopSession(id)
  activate TimerController
  TimerController -> TimerService : stop(user.id, id)
  activate TimerService
  TimerService -> TimerSession : update({id, owner_id}, {status: stopped})
  TimerService --> TimerController : done
  deactivate TimerService
  TimerController --> TimerView : 200
  deactivate TimerController
else end time reached with the app open
  TimerView -> TimerView : showTimeUp()  (MSG11, vibration, sound)
  TimerView -> TimerController : completeSession(id)
  activate TimerController
  TimerController -> TimerService : complete(id, endsAt)
  activate TimerService
  TimerService -> TimerSession : update({id, status: running}, {status: completed, completedAt})
  activate TimerSession
  TimerSession --> TimerService : session
  deactivate TimerSession
  opt session.taskId != null
    TimerService -> TaskService : addFocusTime(taskId, seconds)
    activate TaskService
    TaskService -> Task : update({id}, {focusSeconds + seconds})
    TaskService --> TimerService : done
    deactivate TaskService
  end
  TimerService --> TimerController : session
  deactivate TimerService
  TimerController --> TimerView : 200
  deactivate TimerController
  opt autoStartNext (after 4 focus sessions: long break)
    TimerView -> TimerView : clickStart(next type)
  end
else app closed at the end time
  note over TimerView, TimerService : the every-minute job completes the session\\nand sends MSG09 / MSG10 ("Send due reminders and time-up notices")
end
deactivate TimerView
""")

F("timer", "View and delete focus history", ["UC-24", "UC-25"],
  "The history lists completed sessions grouped by day, week or month with three summary tiles (OI-10). For the partner, a session linked to a private task is shown without the task name (pending OI-06), because RLS does not return that task.",
  [OWNER, ("boundary", "FocusHistoryView", ""), ("control", "TimerController", ""), ("service", "AuthService", ""),
   ("service", "ProfileService", ""), ("service", "TimerService", ""), ("entity", "User", ""), ("entity", "TimerSession", ""), ("entity", "Task", "")],
  """
Owner -> FocusHistoryView : open(ownerId, period)
activate FocusHistoryView
FocusHistoryView -> TimerController : getHistory(query)
activate TimerController
""" + access("TimerController") + """
TimerController -> TimerService : getHistory(access, query)
activate TimerService
TimerService -> TimerSession : select({owner_id, status: completed, started_at in period})
activate TimerSession
TimerSession --> TimerService : sessions
deactivate TimerSession
TimerService -> Task : select({id in taskIds})
activate Task
Task --> TimerService : task titles (RLS applied)
deactivate Task
TimerService -> TimerService : group by period, compute tiles
TimerService --> TimerController : FocusHistoryDto
deactivate TimerService
TimerController --> FocusHistoryView : 200 ApiResponse<FocusHistoryDto>
deactivate TimerController
FocusHistoryView --> Owner : history
opt own history
  Owner -> FocusHistoryView : swipeToDelete(sessionId)
  FocusHistoryView -> TimerController : deleteSession(id)
  activate TimerController
  TimerController -> TimerService : deleteSession(user.id, id)
  activate TimerService
  TimerService -> TimerSession : delete({id, owner_id})
  activate TimerSession
  TimerSession --> TimerService : 1
  deactivate TimerSession
  TimerService --> TimerController : done
  deactivate TimerService
  TimerController --> FocusHistoryView : 204
  deactivate TimerController
end
deactivate FocusHistoryView
""")

# ======================================================================== HABITS
F("habits", "Create or edit habit", ["UC-27"],
  "A habit is saved with its weekdays, daily target and optional reminder time. Its reminder is scheduled on the next applicable weekday. Editing recalculates the streaks, because a change of weekdays or target changes which days count (BR-29).",
  [OWNER, ("boundary", "HabitFormView", ""), ("control", "HabitController", ""), ("service", "AuthService", ""),
   ("service", "HabitService", ""), ("service", "StreakService", ""), ("service", "ReminderService", ""),
   ("entity", "Habit", ""), ("entity", "HabitLog", ""), ("entity", "Reminder", "")],
  """
Owner -> HabitFormView : submit(form)
activate HabitFormView
HabitFormView -> HabitFormView : validate (MSG02, target >= 1)
alt new habit
  HabitFormView -> HabitController : createHabit(body)
  activate HabitController
""" + auth("HabitController") + """
  HabitController -> HabitService : createHabit(user.id, req)
  activate HabitService
  HabitService -> Habit : insert(row)
  activate Habit
  Habit --> HabitService : habit
  deactivate Habit
else edit
  HabitFormView -> HabitController : updateHabit(id, body)
  HabitController -> HabitService : updateHabit(user.id, id, req)
  HabitService -> Habit : update({id, owner_id}, patch)
  activate Habit
  Habit --> HabitService : habit
  deactivate Habit
  HabitService -> StreakService : recalculate(habit, today)
  activate StreakService
  StreakService -> HabitLog : select({habit_id})
  activate HabitLog
  HabitLog --> StreakService : logs
  deactivate HabitLog
  StreakService -> StreakService : computeStreaks(logs, habit, today)
  StreakService -> Habit : update({id}, {currentStreak, longestStreak})
  StreakService --> HabitService : habit
  deactivate StreakService
end
opt reminderTime != null
  HabitService -> ReminderService : scheduleNextForHabit(habit)
  activate ReminderService
  ReminderService -> Reminder : delete({habit_id, sent_at: null}) then insert(next)
  activate Reminder
  Reminder --> ReminderService : reminder
  deactivate Reminder
  ReminderService --> HabitService : done
  deactivate ReminderService
end
HabitService --> HabitController : HabitDto
deactivate HabitService
HabitController --> HabitFormView : 200 / 201 ApiResponse<HabitDto>
deactivate HabitController
HabitFormView --> Owner : habit card
deactivate HabitFormView
""")

F("habits", "Check in a habit", ["UC-26", "UC-28", "UC-29", "UC-30"],
  "Today's habits are listed with the count of the day and streaks. A check adds one to the habit's log of that day; the day is done when the count reaches the target, and extra checks are kept (BR-27). Past days back to the start date can be filled in from Habit Details (BR-30). Streaks are recalculated after each check-in, skipping weekdays the habit does not apply to (BR-29).",
  [OWNER, ("boundary", "HabitListView", ""), ("boundary", "HabitDetailView", ""), ("control", "HabitController", ""),
   ("service", "AuthService", ""), ("service", "ProfileService", ""), ("service", "HabitService", ""), ("service", "StreakService", ""),
   ("entity", "User", ""), ("entity", "Habit", ""), ("entity", "HabitLog", "")],
  """
Owner -> HabitListView : open(ownerId)
activate HabitListView
HabitListView -> HabitController : getHabits(query)
activate HabitController
""" + access("HabitController") + """
HabitController -> HabitService : listHabits(access, query)
activate HabitService
HabitService -> Habit : select({owner_id, is_archived: false})
activate Habit
Habit --> HabitService : habits
deactivate Habit
HabitService -> HabitLog : select({habit_id in ids, log_date: today})
activate HabitLog
HabitLog --> HabitService : logs
deactivate HabitLog
HabitService --> HabitController : HabitDto[]
deactivate HabitService
HabitController --> HabitListView : 200 ApiResponse<HabitDto[]>
deactivate HabitController
Owner -> HabitListView : tapCheck(habitId)
HabitListView -> HabitListView : optimistic update (count + 1)
HabitListView -> HabitController : checkIn(id, {date: today, delta: 1})
activate HabitController
HabitController -> HabitService : checkIn(user.id, id, req)
activate HabitService
HabitService -> Habit : select({id, owner_id})
activate Habit
Habit --> HabitService : habit
deactivate Habit
alt date before startDate or in the future
  HabitService --> HabitController : ValidationError
  HabitController --> HabitListView : 400
else
  HabitService -> HabitLog : select({habit_id, log_date})
  activate HabitLog
  HabitLog --> HabitService : log
  deactivate HabitLog
  alt log exists
    HabitService -> HabitLog : update({id}, {count + delta})
  else
    HabitService -> HabitLog : insert({habit_id, log_date, count: 1})
  end
  HabitService -> StreakService : recalculate(habit, today)
  activate StreakService
  StreakService -> HabitLog : select({habit_id})
  StreakService -> StreakService : computeStreaks(logs, habit, today)
  StreakService -> Habit : update({id}, {currentStreak, longestStreak})
  StreakService --> HabitService : habit
  deactivate StreakService
  HabitService --> HabitController : HabitDto
  HabitController --> HabitListView : 200 ApiResponse<HabitDto>
end
deactivate HabitService
deactivate HabitController
HabitListView --> Owner : x/y and streak updated
deactivate HabitListView
group Log a habit for a past day (UC-29, UC-30)
  Owner -> HabitDetailView : open(habitId)
  activate HabitDetailView
  HabitDetailView -> HabitController : getHabit(id, month)
  activate HabitController
  HabitController -> HabitService : getDetail(access, id, month)
  HabitService --> HabitController : HabitDetailDto
  HabitController --> HabitDetailView : 200
  deactivate HabitController
  Owner -> HabitDetailView : tapPastDay(date)
  HabitDetailView -> HabitController : checkIn(id, {date, delta: 1})
  note right of HabitDetailView : same steps as the check-in above
  deactivate HabitDetailView
end
""")

F("habits", "Archive, restore or delete habit", ["UC-31", "UC-32"],
  "Archiving hides a habit from today's list and stops its reminders; restoring brings both back. Permanent deletion, after MSG13, removes the habit, its logs and its reminders (BR-31).",
  [OWNER, ("boundary", "HabitListView", ""), ("control", "HabitController", ""), ("service", "AuthService", ""),
   ("service", "HabitService", ""), ("service", "ReminderService", ""), ("entity", "Habit", ""), ("entity", "HabitLog", "")],
  """
alt archive or restore (UC-31)
  Owner -> HabitListView : archiveHabit(habitId, archived)
  activate HabitListView
  HabitListView -> HabitController : setArchived(id, archived)
  activate HabitController
""" + auth("HabitController") + """
  HabitController -> HabitService : setArchived(user.id, id, archived)
  activate HabitService
  HabitService -> Habit : update({id, owner_id}, {isArchived: archived})
  activate Habit
  Habit --> HabitService : habit
  deactivate Habit
  alt archived
    HabitService -> ReminderService : deleteForHabit(id)
  else restored
    HabitService -> ReminderService : scheduleNextForHabit(habit)
  end
  HabitService --> HabitController : done
  deactivate HabitService
  HabitController --> HabitListView : 200
  deactivate HabitController
  deactivate HabitListView
else permanently delete (UC-32)
  Owner -> HabitListView : deleteHabit(habitId)
  activate HabitListView
  HabitListView --> Owner : confirm MSG13
  Owner -> HabitListView : confirm
  HabitListView -> HabitController : deleteHabit(id)
  activate HabitController
  HabitController -> HabitService : deleteHabit(user.id, id)
  activate HabitService
  HabitService -> ReminderService : deleteForHabit(id)
  HabitService -> HabitLog : delete({habit_id: id})
  activate HabitLog
  HabitLog --> HabitService : n
  deactivate HabitLog
  HabitService -> Habit : delete({id, owner_id})
  activate Habit
  Habit --> HabitService : 1
  deactivate Habit
  HabitService --> HabitController : done
  deactivate HabitService
  HabitController --> HabitListView : 204
  deactivate HabitController
  deactivate HabitListView
end
""")

# ======================================================================== STATISTICS
F("statistics", "View and compare statistics", ["UC-33", "UC-34"],
  "Statistics are computed on the server for the chosen period in the owner's time zone: tasks completed with the change against the previous period, % on time, day streak, focus time, bar chart and label breakdown (BR-32, BR-33). For the partner, RLS has already removed private tasks. Compare mode computes the same numbers for both people (BR-34).",
  [OWNER, ("boundary", "StatisticsView", ""), ("control", "StatisticsController", ""), ("service", "AuthService", ""),
   ("service", "ProfileService", ""), ("service", "StatisticsService", ""),
   ("entity", "User", ""), ("entity", "Task", ""), ("entity", "TimerSession", ""), ("entity", "Label", "")],
  """
Owner -> StatisticsView : open(ownerId, period)
activate StatisticsView
StatisticsView -> StatisticsController : getStatistics(query)
activate StatisticsController
""" + access("StatisticsController") + """
StatisticsController -> StatisticsService : getStatistics(access, query)
activate StatisticsService
StatisticsService -> Task : select({owner_id, status: done, completed_at in period and previous period})
activate Task
Task --> StatisticsService : tasks (no private tasks for the partner)
deactivate Task
StatisticsService -> TimerSession : select({owner_id, status: completed, started_at in period})
activate TimerSession
TimerSession --> StatisticsService : sessions
deactivate TimerSession
StatisticsService -> Label : select({owner_id})
activate Label
Label --> StatisticsService : labels
deactivate Label
StatisticsService -> StatisticsService : computeDayStreak(completedDays, today)
StatisticsService -> StatisticsService : tiles, bars, label breakdown\\n(in the owner's time zone)
StatisticsService --> StatisticsController : StatisticsDto
deactivate StatisticsService
StatisticsController --> StatisticsView : 200 ApiResponse<StatisticsDto>
deactivate StatisticsController
StatisticsView --> Owner : tiles and charts
opt compare mode
  Owner -> StatisticsView : toggleCompare(true)
  StatisticsView -> StatisticsController : compare(query)
  activate StatisticsController
  StatisticsController -> StatisticsService : compare(user.id, query)
  activate StatisticsService
  StatisticsService -> User : select({id: viewerId})
  activate User
  User --> StatisticsService : viewer with partnerId
  deactivate User
  StatisticsService -> StatisticsService : getStatistics(own access, query)
  StatisticsService -> StatisticsService : getStatistics(partner access, query)
  StatisticsService --> StatisticsController : CompareDto
  deactivate StatisticsService
  StatisticsController --> StatisticsView : 200 ApiResponse<CompareDto>
  deactivate StatisticsController
  StatisticsView --> Owner : both people side by side
end
deactivate StatisticsView
""")

# ======================================================================== SETTINGS
F("settings", "Change settings", ["UC-35"],
  "Appearance settings (theme, accent colour) apply on the device at once and are saved for the user. A new time zone or all-day reminder time recomputes every unsent reminder of the user (BR-08, BR-21).",
  [OWNER, ("boundary", "SettingsView", ""), ("control", "SettingsController", ""), ("service", "AuthService", ""),
   ("service", "SettingsService", ""), ("service", "ReminderService", ""), ("entity", "Settings", ""), ("entity", "User", ""),
   ("entity", "Task", ""), ("entity", "Reminder", "")],
  """
Owner -> SettingsView : open()
activate SettingsView
SettingsView -> SettingsController : getSettings()
activate SettingsController
""" + auth("SettingsController") + """
SettingsController -> SettingsService : getSettings(user.id)
activate SettingsService
SettingsService -> Settings : select({user_id})
activate Settings
Settings --> SettingsService : settings
deactivate Settings
SettingsService --> SettingsController : SettingsDto
deactivate SettingsService
SettingsController --> SettingsView : 200 ApiResponse<SettingsDto>
deactivate SettingsController
Owner -> SettingsView : changeSetting(patch)
SettingsView -> SettingsView : apply theme / accent colour at once
SettingsView -> SettingsController : updateSettings(body)
activate SettingsController
SettingsController -> SettingsService : updateSettings(user.id, req)
activate SettingsService
SettingsService -> Settings : update({user_id}, patch)
activate Settings
Settings --> SettingsService : settings
deactivate Settings
opt timeZone changed
  SettingsService -> User : update({id}, {timeZone})
end
opt timeZone or allDayReminderTime changed
  SettingsService -> ReminderService : recomputeForUser(userId)
  activate ReminderService
  ReminderService -> Task : select({owner_id, status: todo, lead_minutes not null})
  activate Task
  Task --> ReminderService : tasks
  deactivate Task
  loop each task
    ReminderService -> ReminderService : replaceForTask(task)
    ReminderService -> Reminder : delete unsent, insert new
  end
  ReminderService --> SettingsService : done
  deactivate ReminderService
end
SettingsService --> SettingsController : SettingsDto
deactivate SettingsService
SettingsController --> SettingsView : 200 ApiResponse<SettingsDto>
deactivate SettingsController
deactivate SettingsView
""")

F("settings", "Bulk delete completed tasks", ["UC-36"],
  "All of the user's own done tasks are deleted in one request after the confirmation MSG14; the number n is taken from the loaded task list. Sub-tasks are removed by cascade. Done tasks have no unsent reminders.",
  [OWNER, ("boundary", "SettingsView", ""), ("control", "TaskController", ""), ("service", "AuthService", ""),
   ("service", "TaskService", ""), ("entity", "Task", "")],
  """
Owner -> SettingsView : clickDeleteCompleted()
activate SettingsView
SettingsView --> Owner : confirm MSG14 (n tasks)
Owner -> SettingsView : confirm
SettingsView -> TaskController : deleteCompleted()
activate TaskController
""" + auth("TaskController") + """
TaskController -> TaskService : deleteCompleted(user.id)
activate TaskService
TaskService -> Task : delete({owner_id: userId, status: done})
activate Task
Task --> TaskService : n
deactivate Task
TaskService --> TaskController : n
deactivate TaskService
TaskController --> SettingsView : 200 ApiResponse<{deleted: n}>
deactivate TaskController
SettingsView --> Owner : toast, lists refreshed
deactivate SettingsView
""")

# ======================================================================== OFFLINE AND EXPORT
F("offline", "Export data", ["UC-37"],
  "The server returns only the requester's own rows, including their private tasks (BR-37). The file is built on the device: one JSON file, or one CSV file per table in a zip, named cup-po-export-<date>. There is no import.",
  [OWNER, ("boundary", "ExportView", ""), ("control", "ExportController", ""), ("service", "AuthService", ""),
   ("service", "ExportService", ""), ("entity", "Task", ""), ("entity", "Subtask", ""), ("entity", "Label", ""),
   ("entity", "TimerSession", ""), ("entity", "Habit", ""), ("entity", "HabitLog", ""), ("entity", "Settings", "")],
  """
Owner -> ExportView : clickExport(format)
activate ExportView
ExportView -> ExportController : getExportData()
activate ExportController
""" + auth("ExportController") + """
ExportController -> ExportService : collectUserData(user.id)
activate ExportService
ExportService -> Task : select({owner_id})
ExportService -> Subtask : select({task_id in ids})
ExportService -> Label : select({owner_id})
ExportService -> TimerSession : select({owner_id})
ExportService -> Habit : select({owner_id})
ExportService -> HabitLog : select({owner_id})
ExportService -> Settings : select({user_id})
ExportService --> ExportController : ExportDataDto
deactivate ExportService
ExportController --> ExportView : 200 ApiResponse<ExportDataDto>
deactivate ExportController
ExportView -> ExportView : buildFile(data, format)  (JSZip, PapaParse)
ExportView --> Owner : download cup-po-export-<date>, toast MSG17
deactivate ExportView
""")

F("offline", "View data offline", ["UC-38"],
  "The Service Worker serves the cached app shell, and the last loaded data is restored from IndexedDB, so every tab can be read without a connection. Every change is blocked on the device with MSG21 (BR-36). When the connection comes back, visible data is fetched again.",
  [OWNER, ("boundary", "AppShellView", ""), ("boundary", "TodayView", ""), ("boundary", "ServiceWorker", ""),
   ("ext", "OfflineStore", "OfflineStore (IndexedDB)"), ("control", "TaskController", "")],
  """
Owner -> AppShellView : open the app (no connection)
activate AppShellView
AppShellView -> ServiceWorker : onFetch(navigation request)
activate ServiceWorker
ServiceWorker --> AppShellView : cached app shell
deactivate ServiceWorker
AppShellView -> AppShellView : open()
AppShellView -> OfflineStore : restore query cache
OfflineStore --> AppShellView : last loaded data + updatedAt
AppShellView -> AppShellView : showOfflineBanner(updatedAt)  (MSG05)
AppShellView --> Owner : tabs with cached data, read-only
Owner -> TodayView : tickTask(taskId)
activate TodayView
TodayView -> TodayView : navigator.onLine = false
TodayView --> Owner : toast MSG21 (no request sent)
deactivate TodayView
... connection comes back ...
AppShellView -> AppShellView : onOnline()
AppShellView -> TaskController : getTasks(query)
activate TaskController
note right of TaskController : continues as in\\n"View task list and task details"
TaskController --> AppShellView : 200 fresh data
deactivate TaskController
AppShellView -> OfflineStore : persist query cache
deactivate AppShellView
""")
