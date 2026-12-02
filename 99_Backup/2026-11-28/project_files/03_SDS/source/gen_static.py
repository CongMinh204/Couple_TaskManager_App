import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from tables import TABLES, DOMAINS, FKS

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/sdd/out/diagrams"
os.makedirs(OUT, exist_ok=True)

BASE = """skinparam dpi 150
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 12
skinparam ArrowColor #333333
skinparam rectangle {
  BorderColor #3B5B8C
  BackgroundColor #FFFFFF
}
skinparam package {
  BorderColor #3B5B8C
}
skinparam node {
  BorderColor #3B5B8C
  BackgroundColor #EEF3FB
}
skinparam cloud {
  BorderColor #999999
  BackgroundColor #F5F5F5
}
skinparam database {
  BorderColor #3B8C4B
  BackgroundColor #F2F8F2
}
skinparam component {
  BorderColor #3B5B8C
  BackgroundColor #EEF3FB
}
"""

D = {}

# ------------------------------------------------------------------ Legends
D["legend_package"] = """@startuml
""" + BASE + """
left to right direction
package "services" as P1 {
}
package "entities" as P2 {
}
package "controllers" as P3 {
}
package "shared" as P4 {
}
P3 ..> P1 : <<import>>
P1 ..> P2 : <<uses>>
P1 ..> P4 : <<uses>>
note bottom of P4 : A package groups related classes.\\nA dashed arrow is a dependency:\\n<<import>> = imports the functions of the other package\\n<<uses>> = uses classes of the other package
@enduml"""

D["legend_class"] = """@startuml
""" + BASE + """
skinparam classAttributeIconSize 0
hide circle
class "ClassName" as A <<stereotype>> {
  -privateAttribute: Type
  #protectedAttribute: Type
  +publicAttribute: Type
  +method(param: Type): ReturnType
}
class "Generic<T>" as G {
  +data: T
}
class B
class C
class D2 as "D"
class E
class F2 as "F"
class H
class I
B --> C : association
D2 ..> E : dependency
F2 --|> H : generalization
I *-- "many" J : composition
@enduml"""

D["legend_sequence"] = """@startuml
""" + BASE + """
hide footbox
actor "Actor" as A
boundary "View" as V <<boundary>>
control "Controller" as C <<control>>
participant "Service" as S <<service>>
entity "Entity" as E <<entity>>
participant "External" as X <<external>>
A -> V : user action()
activate V
V -> C : call message(params)
activate C
C -> S : method(params)
activate S
S -> S : self message()
alt condition
  S -> E : select(filter)
  activate E
  E --> S : return value
  deactivate E
else other case
  loop for each item
    S -> X : external call
  end
end
S --> C : return
deactivate S
C --> V : response
deactivate C
deactivate V
@enduml"""

D["legend_database"] = """@startuml
""" + BASE + """
hide circle
skinparam linetype ortho
entity "parent_table" as P {
  * id : uuid <<PK>>
  --
  * name : text
  note_text : text
}
entity "child_table" as C {
  * id : uuid <<PK>>
  --
  * parent_id : uuid <<FK>>
  * code : text <<UN>>
}
entity "detail_table" as Dt {
  * id : uuid <<PK>>
  --
  child_id : uuid <<FK>>
}
P ||--o{ C : "one to zero or many"
C |o--o{ Dt : "zero or one to zero or many"
note right of P : * = not null (NN)\\nPK = primary key\\nFK = foreign key\\nUN = unique
@enduml"""

# ------------------------------------------------------------------ Architecture
D["tech_architecture"] = """@startuml
""" + BASE + """
left to right direction
skinparam nodesep 30
skinparam ranksep 60
actor "Owner / Viewer\\n(2 users)" as U
node "User device\\n(phone or computer)" as DEV {
  component "Browser / installed PWA\\nNext.js 16 client (React 19)\\nTailwind CSS 4, shadcn/ui\\nTanStack Query 5" as UI
  component "Service Worker\\n(Serwist 9)" as SW
  database "IndexedDB\\n(OfflineStore)" as IDB
}
cloud "Vercel" as VER {
  component "Next.js 16 server\\nRoute Handlers (Controllers)\\nServices, Zod 4\\nNode.js runtime" as API
  component "Middleware\\n(session refresh)" as MW
}
cloud "Supabase" as SUP {
  component "Supabase Auth" as AUTH
  database "PostgreSQL\\n+ Row Level Security" as PG
  component "pg_cron + pg_net\\n(every minute)" as CRON
}
cloud "Google" as G {
  component "Google OAuth 2.0" as GO
}
cloud "Browser push services\\n(FCM, Apple, Mozilla)" as PUSH
U --> UI
UI --> MW : HTTPS 443\\n/api/* + session cookie
MW --> API
UI ..> SW
SW ..> IDB
UI ..> IDB
API --> PG : HTTPS (PostgREST)\\nuser JWT / service role
API --> AUTH : HTTPS
AUTH --> GO : OAuth 2.0
CRON --> API : HTTPS POST\\n/api/jobs/dispatch + secret
API --> PUSH : Web Push\\n(HTTP/2, VAPID)
PUSH --> SW : push message
@enduml"""

D["software_architecture"] = """@startuml
""" + BASE + """
top to bottom direction
skinparam nodesep 20
skinparam ranksep 35
rectangle "Client UI (browser / PWA)" as CUI #EEF3FB {
  rectangle "Views (pages and components)\\nLoginView, TodayView, CalendarView, TimerView,\\nHabitListView, StatisticsView, SettingsView ..." as V
  rectangle "Hooks (TanStack Query)\\n+ ApiClient" as H
  rectangle "Service Worker\\n+ OfflineStore (IndexedDB)" as SWK
  V -right[hidden]- SWK
}
rectangle "Presentation API (Next.js Route Handlers)" as PAPI #EEF3FB {
  rectangle "Middleware" as M
  rectangle "Controllers\\nAuthController, TaskController, LabelController, CalendarController,\\nPushController, JobController, TimerController, HabitController,\\nStatisticsController, SettingsController, ExportController" as CT
}
rectangle "Business Logic" as BL #EEF3FB {
  rectangle "Services\\nAuthService, ProfileService, TaskService, RecurrenceService, ReminderService,\\nSearchService, LabelService, CalendarService, PushService, ReminderDispatchService,\\nTimerService, HabitService, StreakService, StatisticsService, SettingsService, ExportService" as SV
}
rectangle "Persistence" as PS #F2F8F2 {
  rectangle "SupabaseDb\\n(user JWT client / service-role client)" as DB
}
database "Supabase PostgreSQL\\n+ RLS" as PG
rectangle "Entities\\nUser, Settings, Label, Task, Subtask, Recurrence,\\nReminder, TimerSession, Habit, HabitLog, PushSubscription\\n+ enums" as EN #F2F8F2
rectangle "Shared\\nDTOs and Zod schemas, TimeZoneUtil, DiacriticUtil,\\nApiResponse / AppErrors, Messages (MSG01-MSG21), Settings" as SH #FBFBF2
rectangle "External Integrations\\nGoogle OAuth (via Supabase Auth)\\nBrowser push services (Web Push, VAPID)\\npg_cron + pg_net scheduler" as EX #F5F5F5
V -down-> H
H -down-> M : HTTPS JSON\\n(fetch /api/*)
M -down-> CT
CT -down-> SV
SV -down-> DB
DB -down-> PG
SV -right-> EX : sign-in, Web Push
EX -up-> CT : OAuth callback,\\njob call
EX -up-> SWK : push message
SV .left.> SH
DB .left.> EN
EN -[hidden]up- SH
@enduml"""

D["package_frontend"] = """@startuml
""" + BASE + """
top to bottom direction
skinparam nodesep 25
skinparam ranksep 45
package "app (pages)" as app {
  package "(auth)/login" as a1
  package "(main)/tasks, calendar,\\ntimer, habits, stats, settings" as a2
}
package "components" as components {
  package "tasks" as c1
  package "calendar" as c2
  package "timer" as c3
  package "habits" as c4
  package "stats" as c5
  package "settings" as c6
  package "ui (shadcn/ui)" as c7
}
package "hooks" as hooks
package "services\\n(ApiClient)" as services
package "types\\n(DTOs)" as types
package "schemas\\n(Zod)" as schemas
package "lib" as lib {
  package "offline\\n(IndexedDB)" as l1
  package "export\\n(JSZip, PapaParse)" as l2
  package "time\\n(date-fns-tz)" as l3
}
package "sw\\n(Service Worker)" as sw
package "constants\\n(messages, colours)" as constants
app ..> components : <<import>>
app ..> hooks : <<import>>
components ..> hooks : <<uses>>
hooks ..> services : <<uses>>
hooks ..> l1 : <<uses>>
services ..> types : <<uses>>
components ..> schemas : <<uses>>
components ..> constants : <<uses>>
components ..> l2 : <<uses>>
components ..> l3 : <<uses>>
sw ..> l1 : <<uses>>
@enduml"""

D["package_backend"] = """@startuml
""" + BASE + """
top to bottom direction
skinparam nodesep 25
skinparam ranksep 45
package "app/api (Controllers)" as api {
  package "tasks" as p1
  package "labels" as p2
  package "calendar" as p3
  package "timer" as p4
  package "habits" as p5
  package "statistics" as p6
  package "settings" as p7
  package "export" as p8
  package "push-subscriptions" as p9
  package "jobs/dispatch" as p10
}
package "app/auth/callback" as cb
package "middleware" as mw
package "server" as server {
  package "services" as svc
  package "jobs" as jobs
  package "validators\\n(Zod)" as val
  package "persistence\\n(SupabaseDb)" as per
  package "entities\\n(+ enums, generated DB types)" as ent
  package "dtos" as dtos
}
package "shared" as shared {
  package "utils\\n(TimeZoneUtil, DiacriticUtil)" as u
  package "errors" as err
  package "constants\\n(messages)" as cst
  package "config\\n(VAPID, allowed emails, secrets)" as cfg
}
package "supabase/migrations\\n(SQL: tables, RLS, indexes, pg_cron)" as mig
api ..> svc : <<import>>
api ..> val : <<uses>>
api ..> dtos : <<uses>>
cb ..> svc : <<import>>
p10 ..> jobs : <<import>>
jobs ..> svc : <<uses>>
svc ..> per : <<uses>>
svc ..> ent : <<uses>>
svc ..> dtos : <<uses>>
svc ..> u : <<uses>>
svc ..> err : <<uses>>
per ..> ent : <<uses>>
per ..> cfg : <<uses>>
mw ..> per : <<uses>>
ent ..> mig : <<generated from>>
@enduml"""

# ------------------------------------------------------------------ Database
def er(tables, fkset, title=None):
    lines = ["@startuml", BASE, "hide circle", "skinparam linetype ortho", "left to right direction" if len(tables) > 5 else "top to bottom direction"]
    for t in TABLES:
        if t["name"] not in tables:
            continue
        lines.append(f'entity "{t["name"]}" as {t["name"]} {{')
        pk = [f for f in t["fields"] if f[2]]
        for f in pk:
            lines.append(f"  * {f[0]} : {f[1]} <<PK>>" + (" <<FK>>" if f[3] else ""))
        lines.append("  --")
        for f in t["fields"]:
            if f[2]:
                continue
            tags = []
            if f[3]: tags.append("<<FK>>")
            if f[4]: tags.append("<<UN>>")
            lines.append(f"  {'* ' if f[5] else ''}{f[0]} : {f[1]} {' '.join(tags)}".rstrip())
        lines.append("}")
    for c, p, card in FKS:
        if c in tables and p in tables:
            if card == "one":
                lines.append(f"{p} ||--|| {c}")
            elif card == "many":
                lines.append(f"{p} ||--o{{ {c}")
            elif card == "many0":
                lines.append(f"{p} |o--o{{ {c}")
            elif card == "partner":
                lines.append(f"{p} |o--o| {c} : partner_id")
    lines.append("@enduml")
    return "\n".join(lines)

D["db_overall"] = er([t["name"] for t in TABLES], FKS)
for key, title, desc, tl in DOMAINS:
    D[f"db_{key}"] = er(tl, FKS)

# ------------------------------------------------------------------ State charts
SB = BASE + """skinparam state {
  BorderColor #3B5B8C
  BackgroundColor #EEF3FB
}
"""
D["state_task"] = """@startuml
""" + SB + """
[*] --> Todo : createTask()
state Todo {
  [*] --> Upcoming
  Upcoming --> DueToday : day starts\\n(owner's time zone)
  DueToday --> Overdue : day ends without completion
}
Todo --> Done : completeTask()\\n[set completedAt, isOnTime]
Todo --> PendingDelete : swipeToDelete()
Done --> PendingDelete : swipeToDelete()
PendingDelete --> Todo : clickUndo() [within 5 s]
PendingDelete --> [*] : Undo bar closed /\\ndeleteTask()
Done --> [*] : deleteCompleted()
Todo --> Todo : updateTask()\\n[reminder replaced]
note right of Done : a recurring task creates\\nits next occurrence (Todo)\\nwhen it becomes Done
@enduml"""

D["state_timer"] = """@startuml
""" + SB + """
[*] --> Running : start()\\n[endsAt = now + minutes]
Running --> Completed : complete()\\n[now >= endsAt, by the open app or the job]
Running --> Stopped : stop() or a new session starts
Completed --> Notified : time-up push sent\\n(MSG09 / MSG10)
Completed --> [*] : deleteSession()
Notified --> [*] : deleteSession()
Stopped --> [*]
note right of Running : time left = endsAt - now,\\nso closing the tab does not stop it
@enduml"""

D["state_reminder"] = """@startuml
""" + SB + """
[*] --> Pending : replaceForTask() /\\nscheduleNextForHabit()
Pending --> Sent : job: remindAt <= now\\n[push sent, sentAt = now]
Pending --> Replaced : task edited, settings changed\\n(new reminder created)
Pending --> Cancelled : task done or deleted,\\nhabit archived or deleted
Replaced --> [*]
Cancelled --> [*]
Sent --> [*]
@enduml"""

D["state_habit"] = """@startuml
""" + SB + """
[*] --> Active : createHabit()
state Active {
  [*] --> NotDoneToday
  NotDoneToday --> NotDoneToday : checkIn() [count < target]
  NotDoneToday --> DoneToday : checkIn() [count >= target]
  DoneToday --> DoneToday : checkIn() [extra checks kept]
  DoneToday --> NotDoneToday : new day (owner's time zone)
}
Active --> Archived : setArchived(true)\\n[reminders removed]
Archived --> Active : setArchived(false)\\n[reminder scheduled]
Active --> [*] : deleteHabit()
Archived --> [*] : deleteHabit()
@enduml"""

for k, v in D.items():
    open(f"{OUT}/{k}.puml", "w").write(v)
print(len(D), "static diagrams")
