import copy, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from PIL import Image

from tables import TABLES, DOMAINS, ENUMS, RLS, INDEXES
from classes import CLASSES, SHARED
from flows import FLOWS, FEATURES

SRC = "/mnt/project-files/CupPo_Report3_SRS.docx"
DIA = "/tmp/claude-0/sdd/out/diagrams"
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/sdd/out/CupPo_Report4_SDD.docx"

# ====================================================================== content model (ops)
OPS = []
def H(level, text): OPS.append(("h", level, text))
def P(text, **kw): OPS.append(("p", text, kw))
def B(items): OPS.append(("bullets", items))
def FIG(name, caption, label=None): OPS.append(("fig", name, caption, label))
def TAB(header, rows, caption, widths=None): OPS.append(("table", header, rows, caption, widths))
def RAW(kind, *a): OPS.append((kind,) + a)
def LABEL(text): OPS.append(("label", text))

# ---------------------------------------------------------------------- I. Record of changes
H(1, "I. Record of Changes")
TAB(["Date", "A*, M, D", "In charge", "Change Description"],
    [["28/11/2026", "A", "aiden", "Version 1.0: first draft of the Software Design Document, based on the approved SRS (Report 3) and the approved SDD plan."]],
    "Record of changes", [1.1, 0.9, 1.1, 3.2])
P("*A - Added, M - Modified, D - Deleted")

# ---------------------------------------------------------------------- II. Definitions
H(1, "II. Definitions")
H(2, "1. Acronyms")
ACR = [
    ("CPT", "Cúp pồ todolist app. The system described in this document."),
    ("SDD", "Software Design Document. Describes the architecture, database design, detailed design and class specifications."),
    ("SRS", "Software Requirement Specification (Report 3). The input of this design."),
    ("API", "Application Programming Interface. The HTTP endpoints /api/* used by the client."),
    ("REST", "Representational State Transfer. Style of the HTTP API."),
    ("HTTP(S)", "Hypertext Transfer Protocol (Secure). Protocol between the client, Vercel and Supabase."),
    ("JSON", "JavaScript Object Notation. Format of requests, responses and the JSON export."),
    ("CSV", "Comma-Separated Values. Format of the CSV export."),
    ("PWA", "Progressive Web App. A web app that can be installed on the home screen and work offline."),
    ("SW", "Service Worker. Background script of the PWA for caching and push messages."),
    ("RLS", "Row Level Security. PostgreSQL rules that decide which rows each user can read or write."),
    ("JWT", "JSON Web Token. Token of the signed-in user, sent with every request to Supabase."),
    ("OAuth", "Open Authorization 2.0. Protocol used for Google sign-in."),
    ("VAPID", "Voluntary Application Server Identification. Key pair that identifies the server to the browser push services."),
    ("DTO", "Data Transfer Object. Request or response object exchanged between the client and the API."),
    ("UTC", "Coordinated Universal Time. Every time is stored in UTC."),
    ("IANA", "Internet Assigned Numbers Authority. Source of time zone names such as Asia/Saigon."),
    ("UC", "Use case, as numbered in the SRS (UC-01 to UC-38)."),
    ("SC", "Screen, as numbered in the SRS (SC-01 to SC-15)."),
    ("BR", "Business rule, as numbered in the SRS (BR-01 to BR-38)."),
    ("MSG", "System message, as numbered in the SRS (MSG01 to MSG21)."),
    ("OI", "Open issue of the SRS (OI-01 to OI-16), still waiting for a decision."),
    ("PK / FK / UN / NN", "Primary key / Foreign key / Unique / Not null."),
]
TAB(["Acronym", "Description"], [list(a) for a in ACR], "Acronyms", [1.4, 4.9])
H(2, "2. List of Figures and Tables")
H(3, "2.1 List of Figures")
RAW("list_figures")
H(3, "2.2 List of Tables")
RAW("list_tables")
H(2, "3. Legend")
H(3, "3.1 Package Diagram")
B(["A package groups related classes or files.",
   "<<import>>: one package imports the functions of another package.",
   "<<uses>>: one package uses classes of another package."])
FIG("legend_package", "Package diagram legend")
H(3, "3.2 Class Diagram")
P("Class name: shown in the first partition with its stereotype: <<boundary>> for a View, <<control>> for a Controller, <<service>> for a Service, <<entity>> for an Entity and <<DTO>> for a data transfer object. A generic class is written with its type parameter, for example ApiResponse<T>.")
P("Class attributes: shown in the second partition; the type follows the colon. Class operations: shown in the third partition; the return type follows the colon at the end of the signature and each parameter type follows the parameter name. In the detailed design, a class diagram shows only the operations used by its flow.")
FIG("legend_class", "Class diagram legend")
TAB(["Character", "Visibility", "Meaning"],
    [["-", "private", "Used only inside the class."], ["#", "protected", "Used by the class and its subclasses."],
     ["~", "package private", "Used inside the same package."], ["+", "public", "Used by any class."]],
    "Class visibility notation", [1.2, 1.6, 3.5])
H(3, "3.3 Sequence Diagram")
P("Every sequence diagram uses the same five kinds of lifelines, in this order from left to right: Actor, View <<boundary>>, Controller <<control>>, Service and Entity. External systems are drawn in grey with the <<external>> stereotype. A solid arrow is a call of a function and is labelled with the function name and arguments; a dashed arrow is the return. Messages are numbered.")
FIG("legend_sequence", "Sequence diagram legend")
TAB(["Element", "Description"],
    [["Actor", "A person or an external system that starts the flow (Owner, Viewer, Reminder Scheduler)."],
     ["Participant", "An object of the system: View, Controller, Service or Entity."],
     ["Activation", "Thin rectangle on a lifeline: the object is processing or waiting for a synchronous answer."],
     ["Call message", "Solid arrow: a synchronous call of a function."],
     ["Return message", "Dashed arrow: the value or response returned to the caller."],
     ["Self message", "Arrow back to the same lifeline: an internal step of the object."],
     ["alt / opt", "Frame with conditions: only one branch (alt) or an optional branch (opt) is executed."],
     ["loop", "Frame whose messages are repeated while the condition holds."],
     ["group / note", "A named part of the flow, or a comment."]],
    "Sequence diagram notation", [1.6, 4.7])
H(3, "3.4 Database Design")
P("Database diagrams use crow's foot notation. Each box is a table with its columns and types. Columns marked * are not null; <<PK>>, <<FK>> and <<UN>> mark primary keys, foreign keys and unique columns.")
FIG("legend_database", "Database design legend")

# ---------------------------------------------------------------------- III. SDD
H(1, "III. Software Design Document")
H(2, "1. System Design")
H(3, "1.1 System Architecture")
H(4, "1.1.1 Technology Architecture Diagram")
P("Cúp pồ todolist app serves exactly two people, so it needs no servers of its own. The whole application is one Next.js project written in TypeScript: the same project contains the user interface (frontend) and the API (backend). It is hosted on Vercel, which builds every push to GitHub and runs the API as serverless functions on Node.js. Supabase provides the PostgreSQL database with Row Level Security, the Google sign-in (Supabase Auth) and the scheduler (pg_cron) that wakes the API every minute to send reminders. Notifications reach the devices through the browsers' own push services. Every part has a free plan large enough for two users.")
FIG("tech_architecture", "Technology architecture diagram")
P("Software architecture components:", bold=True)
LABEL("Frontend layer")
TAB(["Component", "Technology", "Description", "Purpose"], [
    ["Next.js 16 (React 19)", "React framework", "Framework for web applications; pages are React components inside the App Router.", "Builds the five tabs and every screen (SC-01 to SC-15) for phones and computers."],
    ["TypeScript 7", "Typed JavaScript", "Adds static types to JavaScript; the same types are used by the frontend and the backend.", "One definition of every DTO; mistakes are found while typing."],
    ["Tailwind CSS 4", "CSS framework", "Utility-first CSS.", "Responsive layout, light and dark themes, five accent colours."],
    ["shadcn/ui (Radix)", "UI components", "Accessible components copied into the project (dialog, sheet, tabs, toast, date picker).", "Dialogs MSG06 / MSG13, task form sheet, Undo toast, easy restyling."],
    ["TanStack Query 5", "Server-state library", "Fetches, caches and refreshes API data; supports optimistic updates.", "Instant tick and Undo, refresh on focus and on reconnect."],
    ["Serwist 9", "Service Worker / PWA", "Builds the Service Worker of the Next.js app.", "Install on the home screen, offline app shell, receives Web Push."],
    ["IndexedDB (idb)", "Browser storage", "Database inside the browser.", "Keeps the last loaded data for offline reading (UC-38)."],
    ["Recharts", "Chart library", "React charts.", "Bar chart and label breakdown of Statistics and Habit Details."],
    ["JSZip, PapaParse", "File libraries", "Create zip files and CSV text in the browser.", "Export as JSON or zipped CSV on the device (UC-37)."],
], "Frontend layer", [1.3, 1.1, 2.0, 1.9])
LABEL("Backend layer")
TAB(["Component", "Technology", "Description", "Purpose"], [
    ["Next.js Route Handlers", "Web API (Next.js 16)", "Files app/api/**/route.ts that answer HTTP requests.", "The Controller layer: REST endpoints /api/*."],
    ["Next.js Middleware", "Request pipeline", "Code that runs before every request.", "Refreshes the Supabase session cookie and redirects signed-out users to Login."],
    ["Node.js", "JavaScript runtime", "Runs the TypeScript backend on Vercel Functions.", "Executes Controllers and Services on demand."],
    ["Zod 4", "Validation library", "Schemas that check data at runtime and produce TypeScript types.", "Validates every request DTO; the same schemas validate the forms."],
    ["supabase-js 2, @supabase/ssr", "Database client", "Client of the Supabase REST API and Auth with cookie sessions.", "Persistence layer (SupabaseDb) with the user's JWT, so RLS applies."],
    ["web-push", "Push library", "Sends Web Push messages signed with VAPID keys.", "Reminders (MSG08) and time-up notices (MSG09, MSG10)."],
    ["date-fns, date-fns-tz", "Date library", "Date arithmetic and IANA time zone conversion.", "'Today' of each person, next occurrence, reminder time, statistics."],
], "Backend layer", [1.4, 1.2, 1.9, 1.8])
LABEL("Database layer")
TAB(["Component", "Technology", "Description", "Purpose"], [
    ["Supabase PostgreSQL", "Relational database", "Managed PostgreSQL.", "Stores the 11 tables; all times in UTC (timestamptz)."],
    ["Row Level Security", "PostgreSQL feature", "Policies evaluated for every row of every query.", "Owner reads and writes own rows; partner reads only, never private tasks (BR-04, BR-05)."],
    ["pg_trgm", "PostgreSQL extension", "Trigram index for LIKE searches.", "Fast diacritic-insensitive search on tasks.search_text."],
    ["pg_cron, pg_net", "PostgreSQL extensions", "Job scheduler and HTTP client inside the database.", "Calls /api/jobs/dispatch every minute (Vercel's free plan cannot run a job every minute)."],
], "Database layer", [1.4, 1.2, 1.9, 1.8])
LABEL("Infrastructure")
TAB(["Component", "Technology", "Description", "Purpose"], [
    ["Vercel (Hobby)", "Hosting", "Hosting platform of Next.js with HTTPS and automatic deployments.", "Runs the PWA and the API; deploys every push to GitHub."],
    ["Supabase Cloud (Free)", "Backend platform", "Managed PostgreSQL, Auth and extensions.", "Database, sign-in and scheduler; daily backups."],
], "Infrastructure", [1.4, 1.2, 1.9, 1.8])
P("No Docker container or virtual server is used in production: Vercel and Supabase run and scale the application, provide HTTPS and backups, and cost nothing for two users. Docker is used only on the developer's computer by the Supabase CLI to run a local copy of Supabase for testing.")
LABEL("External services and integrations")
TAB(["Component", "Technology", "Description", "Purpose"], [
    ["Google OAuth 2.0", "Identity provider", "Google sign-in, used through Supabase Auth.", "Sign-in; the returned email is checked against the 2 allowed emails (BR-01)."],
    ["Browser push services", "FCM, Apple Push, Mozilla Push", "Services of the browser vendors that deliver Web Push messages.", "Delivers reminders and time-up notices even when the app is closed (BR-20)."],
], "External services and integrations", [1.4, 1.2, 1.9, 1.8])
LABEL("Development tools")
TAB(["Component", "Technology", "Description", "Purpose"], [
    ["GitHub", "Version control", "Git hosting connected to Vercel.", "Source code; each push triggers a deployment."],
    ["Supabase CLI (Docker)", "Local database", "Runs Supabase locally and applies SQL migrations.", "Tests migrations and RLS policies without touching real data."],
    ["ESLint, Prettier", "Code quality", "Linter and formatter.", "Consistent code style."],
    ["Vitest, Playwright", "Testing", "Unit tests and end-to-end browser tests.", "Tests of Services (recurrence, streaks, time zones) and of the main flows."],
], "Development tools", [1.4, 1.2, 1.9, 1.8])
LABEL("Communication protocols")
TAB(["Protocol", "Port", "Components involved", "Description"], [
    ["HTTPS", "443", "Browser -> Vercel", "Pages and /api/* requests; the session is an httpOnly cookie."],
    ["HTTPS (REST)", "443", "Vercel -> Supabase", "SupabaseDb calls PostgREST with the user's JWT (or the service role for the job)."],
    ["OAuth 2.0", "443", "Browser -> Supabase Auth -> Google", "Authorization code flow; the code returns to /auth/callback."],
    ["Web Push (HTTP/2 + VAPID)", "443", "Vercel -> push service -> Service Worker", "Encrypted push messages signed with the VAPID private key."],
    ["HTTPS (pg_net)", "443", "Supabase -> Vercel", "POST /api/jobs/dispatch every minute with a secret in the Authorization header."],
], "Communication protocols", [1.5, 0.6, 1.9, 2.3])

H(4, "1.1.2 Software Architecture Diagram")
P("A layered architecture is used: Client UI, Presentation API, Business Logic and Persistence, supported by the Shared and Entities layers. Each layer calls only the layer below it, and the layers match the lifelines of every sequence diagram (View, Controller, Service, Entity). Clean Architecture was considered, but its extra interfaces and mappers bring more code than a one-developer project with two users needs. The accepted trade-off is a tighter coupling between layers, which is acceptable for this size. The frontend and the backend live in one Next.js project and share the same TypeScript types.")
FIG("software_architecture", "Software architecture diagram")
H(5, "1.1.2.1 External Integrations")
P("Third-party services that the system does not implement itself:")
B(["Google OAuth (through Supabase Auth): identity of the two users.",
   "Browser push services (FCM, Apple, Mozilla): delivery of Web Push messages to every registered device.",
   "pg_cron and pg_net (Supabase): the Reminder Scheduler that calls the job endpoint every minute."])
H(5, "1.1.2.2 Client UI")
P("The part that runs in the browser or in the installed PWA. It collects input, shows data and calls the API. It has three parts:")
B(["Views: Next.js pages and React components of the screens SC-01 to SC-15, for example LoginView, TodayView, TaskFormView, CalendarView, TimerView, HabitListView, StatisticsView and SettingsView. Views hold no business rule other than form validation.",
   "Hooks and ApiClient: TanStack Query hooks (useTasks, useHabits, useTimer, ...) call ApiClient, which wraps fetch('/api/...'). They cache data, refresh it and perform optimistic updates.",
   "Service Worker and OfflineStore: cache the app shell, keep the last data in IndexedDB and receive push messages."])
H(5, "1.1.2.3 Presentation API")
P("The entry point of the backend. Next.js Route Handlers expose REST endpoints; in this document each group of handlers is modelled as a Controller class. A Controller reads the signed-in user, validates the request DTO with Zod, calls one Service and wraps the result in ApiResponse<T>. The Middleware refreshes the session before every request.")
B([f"{n}: {c['desc']}" for n, c in CLASSES.items() if c["kind"] == "controller"])
H(5, "1.1.2.4 Business Logic")
P("Services hold every business rule of the SRS. They are plain TypeScript classes, independent of HTTP, so they can be unit-tested.")
B([f"{n}: {c['desc']}" for n, c in CLASSES.items() if c["kind"] == "service"])
H(5, "1.1.2.5 Persistence")
P("SupabaseDb is the only access to the database, the equivalent of a DbContext. It is a typed supabase-js client created for each request with the caller's JWT, so Row Level Security filters every query a second time even if a Service has a bug. A second client with the service-role key exists only on the server and is used only by the every-minute job, which must read the reminders of both people. The schema, RLS policies, indexes and the pg_cron schedule are kept as SQL migration files in supabase/migrations.")
H(5, "1.1.2.6 Shared")
P("Common code used by several layers, including the client:")
B([f"{n}: {d}" for n, layer, d in SHARED if layer == "Shared"] + ["DTOs: request and response types of the API (section 4.3), shared by the frontend and the backend."])
H(5, "1.1.2.7 Entities")
P("Entities are the TypeScript types of the database rows, generated from the schema by the Supabase CLI. Each entity matches one table of section 2. Entities are used by the Services and the Persistence layer; they are not sent to the client directly but are mapped to DTOs.")
B([f"{t['entity']}: {t['desc']}" for t in TABLES])
H(5, "1.1.2.8 Interaction between Frontend and Backend")
P("The frontend never accesses the database directly. Every read and write goes through the API, and RLS stays enabled as a second line of protection. The main interactions are:")
B(["Request and response: View -> TanStack Query hook -> ApiClient fetch('/api/...') with the session cookie -> Middleware -> Controller (Zod validation) -> Service -> SupabaseDb with the user's JWT -> JSON ApiResponse<T>. Errors return 400, 401, 403, 404 or 500 with a message code of the SRS (for example MSG18).",
   "Google sign-in: LoginView -> Supabase Auth -> Google -> /auth/callback -> AuthController exchanges the code, AuthService checks the 2-email allow list (MSG01) and ProfileService creates the profile and default settings on the first sign-in. The session is kept in httpOnly cookies.",
   "Partner view: the same endpoints take an optional ownerId. ProfileService resolves an AccessContext (owner, time zones, readOnly). The Viewer only reads, private tasks are never returned, and any write is refused with 403 MSG18.",
   "Offline: the Service Worker serves the cached app shell and the TanStack Query cache is persisted to IndexedDB. Without a connection the data is shown read-only, write controls show MSG21, and data is fetched again when the connection returns.",
   "Reminders: a device registers its push subscription (POST /api/push-subscriptions). Saving a task computes remind_at in UTC. Every minute pg_cron calls /api/jobs/dispatch, which sends due reminders and time-up notices with web-push. The Service Worker shows the notification and opens the task on click.",
   "Time zones: the database stores UTC. 'Today', overdue, on-time, habit days and statistics are computed in the owner's zone; the API returns UTC times with the owner's zone and the client shows them in the viewer's zone.",
   "Delete with Undo: the client hides the task at once and sends DELETE only after the Undo bar closes (about 5 seconds); Undo cancels without any request."])

H(3, "1.2 Package Diagram")
H(4, "1.2.1 Frontend Package Diagram")
P("The frontend is organised by feature: the app directory only holds pages, components render the screens, hooks hold client-side logic and services wrap API calls. This keeps business logic out of the pages. The trade-off is a larger number of small files.")
FIG("package_frontend", "Frontend package diagram")
TAB(["No", "Package", "Description"], [
    ["01", "app", "Next.js App Router pages and layouts: (auth)/login and (main)/tasks, calendar, timer, habits, stats, settings; also manifest, error and not-found pages."],
    ["02", "components", "React components grouped by feature (tasks, calendar, timer, habits, stats, settings) and ui for the shadcn/ui building blocks."],
    ["03", "hooks", "TanStack Query hooks (useTasks, useCalendar, useTimer, useHabits, useStatistics, useSettings) with optimistic updates."],
    ["04", "services", "ApiClient and one small module per API resource."],
    ["05", "types", "DTO types shared with the backend."],
    ["06", "schemas", "Zod schemas of the forms, shared with the backend validators."],
    ["07", "lib/offline", "OfflineStore: persistence of the query cache in IndexedDB."],
    ["08", "lib/export", "File builder of the export (JSZip, PapaParse)."],
    ["09", "lib/time", "Time zone helpers (TimeZoneUtil) used for display."],
    ["10", "sw", "Service Worker source built by Serwist: caching, push and notification click."],
    ["11", "constants", "Vietnamese messages MSG01 to MSG21, accent colours, icons."],
], "Frontend packages", [0.5, 1.3, 4.5])
H(4, "1.2.2 Backend Package Diagram")
P("The backend follows the layers of 1.1.2. Route handlers stay thin; rules live in server/services and every database call goes through server/persistence.")
FIG("package_backend", "Backend package diagram")
TAB(["No", "Package", "Description"], [
    ["01", "app/api/*", "Route handlers (Controllers): tasks, labels, calendar, timer, habits, statistics, settings, export, push-subscriptions, jobs/dispatch."],
    ["02", "app/auth/callback", "OAuth callback handled by AuthController."],
    ["03", "middleware", "Session refresh and redirect of signed-out users."],
    ["04", "server/services", "Business Logic services (section 4.2)."],
    ["05", "server/jobs", "ReminderDispatchService used by the every-minute job."],
    ["06", "server/validators", "Zod schemas of request DTOs."],
    ["07", "server/persistence", "SupabaseDb: user client and service-role client."],
    ["08", "server/entities", "Entity types and enums generated from the database schema."],
    ["09", "server/dtos", "Request and response DTOs (section 4.3), re-exported to the frontend types."],
    ["10", "shared/utils", "TimeZoneUtil and DiacriticUtil."],
    ["11", "shared/errors", "ValidationError, UnauthorizedError, ForbiddenError, NotFoundError and their HTTP mapping."],
    ["12", "shared/constants", "Message codes and default values (BR-02)."],
    ["13", "shared/config", "Typed environment values: allowed emails, VAPID keys, job secret, Supabase URL and keys."],
    ["14", "supabase/migrations", "SQL migrations: tables, enums, indexes, RLS policies and the pg_cron schedule."],
], "Backend packages", [0.5, 1.5, 4.3])
H(4, "1.2.3 Naming Conventions")
TAB(["Item", "Convention", "Example"], [
    ["Package / folder", "lower case, kebab-case", "push-subscriptions, server/services"],
    ["Class", "PascalCase with a layer suffix", "TodayView, TaskController, TaskService"],
    ["Entity", "PascalCase, singular", "Task, HabitLog"],
    ["DTO", "PascalCase with Dto, Request or Query", "TaskDto, CreateTaskRequest, TaskQuery"],
    ["Method / attribute", "camelCase", "completeTask(), remindAt"],
    ["Table / column", "snake_case, tables plural", "timer_sessions.ends_at"],
    ["API route", "REST, plural nouns", "POST /api/tasks/{id}/complete"],
], "Naming conventions", [1.6, 2.2, 2.5])

# ---------------------------------------------------------------------- 2. Database design
H(2, "2. Database Design")
P("The database is Supabase PostgreSQL. It has 11 tables derived from the entity relationship diagram of the SRS. Every table that holds personal data has owner_id (or user_id), so every record has exactly one owner (BR-03). Times are stored as timestamptz in UTC; days that belong to a person (due_date, log_date) are stored as date in that person's time zone. Primary keys are UUIDs. Access is controlled by Row Level Security policies (2.10).")
LABEL("Overall")
FIG("db_overall", "Database design: overall")
for i, (key, title, desc, tl) in enumerate(DOMAINS, 1):
    H(3, f"2.{i} {title}")
    P(desc)
    FIG(f"db_{key}", f"Database design: {title}")
n0 = len(DOMAINS)
H(3, f"2.{n0+1} Table Descriptions")
TAB(["No", "Table", "Description"], [[f"{i:02d}", t["name"], t["desc"]] for i, t in enumerate(TABLES, 1)],
    "Table descriptions", [0.5, 1.5, 4.3])
H(3, f"2.{n0+2} Table Details")
for i, t in enumerate(TABLES, 1):
    H(4, f"2.{n0+2}.{i} {t['name']}")
    P(t["desc"])
    rows = [[f"{j:02d}", f[0] + " (" + f[1] + ")", "x" if f[2] else "", "x" if f[3] else "", "x" if f[4] else "", "x" if f[5] else "", f[6]]
            for j, f in enumerate(t["fields"], 1)]
    TAB(["No", "Field", "PK", "FK", "UN", "NN", "Description"], rows, f"Table {t['name']}", [0.4, 1.9, 0.35, 0.35, 0.35, 0.35, 2.6])
H(3, f"2.{n0+3} Enumerations")
TAB(["Type", "Values", "Description"], [list(e) for e in ENUMS], "Enumeration types", [1.4, 2.4, 2.5])
H(3, f"2.{n0+4} Indexes")
TAB(["Table", "Index", "Used by"], [list(x) for x in INDEXES], "Indexes", [1.3, 2.5, 2.5])
H(3, f"2.{n0+5} Row Level Security Policies")
P("RLS is enabled on every table. auth.uid() is the signed-in user; the partner is users.partner_id of that user. Policies are the final guard of BR-04 and BR-05: even a faulty Service or a direct call with the public key cannot read a private task of the other person or change their data.")
TAB(["Table", "Read (select)", "Write (insert, update, delete)"], [list(r) for r in RLS], "Row Level Security policies", [1.4, 2.6, 2.3])

# ---------------------------------------------------------------------- 3. Detailed design
RAW("orient", True)
H(2, "3. Detailed Design")
P("This section gives, for each main flow, a class diagram with the classes and operations used by the flow and a sequence diagram of the flow. The 38 use cases of the SRS are covered by 25 flows: use cases with the same structure share one flow, and the use cases covered are listed under each flow.")
LABEL("Overall class diagram")
P("The overall class diagram shows the Controllers, Services and Entities and their dependencies. Members are hidden; they are given in the class diagrams of each flow and in section 4. Every Controller also depends on AuthService to read the signed-in user; these links are not drawn.")
FIG("overall_class", "Overall class diagram")
fi = 0
for si, (fkey, ftitle) in enumerate(FEATURES, 1):
    H(3, f"3.{si} {ftitle}")
    k = 0
    for flow in FLOWS:
        if flow["feature"] != fkey:
            continue
        fi += 1; k += 1
        H(4, f"3.{si}.{k} {flow['title']}")
        P(flow["desc"])
        P("Use cases: " + ", ".join(flow["ucs"]), italic=True)
        FIG(f"flow{fi:02d}_class", f"{flow['title']}: class diagram", "Class diagram")
        FIG(f"flow{fi:02d}_seq", f"{flow['title']}: sequence diagram", "Sequence diagram")

# ---------------------------------------------------------------------- 4. Class specification
def spec_rows(c):
    rows = [["", "Attributes", ""]]
    for j, (v, n, t, pur) in enumerate(c["attrs"], 1):
        vis = {"-": "private", "+": "public", "#": "protected", "~": "package"}[v]
        rows.append([str(j), n, f"Visibility: {vis}\nType: {t}\nPurpose: {pur}"])
    rows.append(["", "Methods/Operations", ""])
    for j, (v, n, p, r, pur) in enumerate(c["methods"], 1):
        vis = {"-": "private", "+": "public", "#": "protected", "~": "package"}[v]
        ps = []
        for part in [x for x in p.split(";") if x.strip()]:
            if "=" in part:
                a, d = part.split("=", 1)
                ps.append(f"- {a.strip()}: {d.strip()}")
            else:
                ps.append(f"- {part.strip()}")
        txt = f"Visibility: {vis}\nReturn: {r}\nPurpose: {pur}"
        txt += "\nParameters:\n" + ("\n".join(ps) if ps else "- none")
        rows.append([str(j), f"{n}()", txt])
    return rows

RAW("orient", False)
H(2, "4. Class Specification")
P("This section specifies the Controllers, Services and DTOs. Views are described by their screens in the SRS and by the class diagrams of section 3; Entities are specified by the table details of section 2. Controller methods are Route Handlers: they return a Response whose JSON body is ApiResponse<T>.")
H(3, "4.1 Controller")
for i, (n, c) in enumerate([(n, c) for n, c in CLASSES.items() if c["kind"] == "controller"], 1):
    H(4, f"4.1.{i} {n}")
    P(f"{c['desc']} Package: {c['pkg']}.")
    OPS.append(("spec", spec_rows(c), f"{n} specification"))
H(3, "4.2 Service")
for i, (n, c) in enumerate([(n, c) for n, c in CLASSES.items() if c["kind"] == "service"], 1):
    H(4, f"4.2.{i} {n}")
    P(f"{c['desc']} Package: {c['pkg']}.")
    OPS.append(("spec", spec_rows(c), f"{n} specification"))
H(3, "4.3 Data Transfer Objects (DTOs)")
P("DTOs are TypeScript types in the shared types package. Request DTOs have a Zod schema with the same name followed by Schema (for example CreateTaskRequestSchema). All attributes are public.")
for i, (n, c) in enumerate([(n, c) for n, c in CLASSES.items() if c["kind"] == "dto"], 1):
    H(4, f"4.3.{i} {n}")
    P(c["desc"])
    TAB(["No", "Name", "Type", "Visibility", "Purpose"], [[str(j), a[1], a[2], "public", a[3]] for j, a in enumerate(c["attrs"], 1)],
        f"{n}", [0.4, 1.5, 1.9, 0.8, 1.7])

# ---------------------------------------------------------------------- 5. Other design specifications
H(2, "5. Other Design Specifications")
H(3, "5.1 State-Chart Diagrams")
H(4, "5.1.1 Task")
P("A task is Todo until it is completed. While Todo it moves between Upcoming, Today and Overdue only because the owner's day changes; an overdue task is never moved automatically (BR-11). A delete first waits for the Undo bar (BR-17).")
FIG("state_task", "State chart: Task")
H(4, "5.1.2 Timer session")
P("A session is Running from start() until its end time, when it is completed by the open app or by the job, whichever comes first; complete() only changes a running session, so it happens once.")
FIG("state_timer", "State chart: Timer session")
H(4, "5.1.3 Reminder")
P("A reminder is created Pending and ends Sent, Replaced or Cancelled. Only Pending reminders are read by the job.")
FIG("state_reminder", "State chart: Reminder")
H(4, "5.1.4 Habit")
P("A habit is Active or Archived. While Active, each day of the owner starts Not done and becomes Done when the count reaches the target; extra checks are kept (BR-27).")
FIG("state_habit", "State chart: Habit")

H(3, "5.2 Algorithms")
H(4, "5.2.1 Next occurrence of a recurring task")
B(["Input: the rule (repeat_type, anchor_date, end_date, max_count, occurrence_count) and the due date of the completed occurrence.",
   "Daily: due date + 1 day. Weekly: due date + 7 days.",
   "Monthly: take the next month; the day is min(day of anchor_date, number of days of that month). The anchor keeps the original day, so 31 January gives 28 or 29 February, then 31 March (BR-14).",
   "If end_date is set and the new date is after it, or occurrence_count = max_count, the series has ended and no occurrence is created.",
   "Otherwise insert the new task with the same fields, status Todo, sub-tasks copied unticked, occurrence_count + 1 and a new reminder (BR-15)."])
H(4, "5.2.2 On-time flag")
B(["completedDay = the date of completed_at converted to the owner's time zone.",
   "is_on_time = completedDay <= due_date. The end time is ignored (BR-19)."])
H(4, "5.2.3 Reminder time")
B(["No reminder when lead_minutes is null.",
   "Timed task: remind_at = start_at - lead_minutes.",
   "All-day task: remind_at = (due_date at all_day_reminder_time in the owner's zone, converted to UTC) - lead_minutes (BR-21).",
   "A reminder whose time is already past when the task is saved is not created.",
   "Habit: the next applicable weekday at reminder_time in the owner's zone (OI-11 may skip days already done)."])
H(4, "5.2.4 Habit streaks")
B(["A day is done when count >= daily_target (BR-27). Only weekdays in habits.weekdays are considered; other weekdays are skipped and do not break the streak (BR-29).",
   "Current streak: walk back from today (or from yesterday when today is applicable but not done yet) and count consecutive done applicable days, stopping at the first applicable day that is not done or at start_date.",
   "Longest streak: the longest run of consecutive done applicable days since start_date.",
   "Both values are stored in habits after every check-in, edit or past-day log (BR-30)."])
H(4, "5.2.5 Day streak of Statistics")
B(["Take the set of days (owner's zone) with at least one completed task (BR-32).",
   "Count consecutive days back from today; if today has none yet, start from yesterday."])
H(4, "5.2.6 Time zone handling")
B(["Stored: timestamptz in UTC; due_date and log_date as date in the owner's zone; users.time_zone as an IANA name.",
   "'Today' of a person = current UTC time converted to that person's zone (TimeZoneUtil).",
   "Statistics periods (7 days, month, year) start at midnight of the owner's zone.",
   "Display: the API returns UTC ISO strings and ownerTimeZone; the client converts to the viewer's zone (BR-08)."])
H(4, "5.2.7 Diacritic-insensitive search")
B(["normalize(text) = lower case, đ/Đ replaced by d, Unicode NFD and removal of combining marks (BR-35).",
   "tasks.search_text = normalize(title + notes + label name + sub-task titles), rebuilt whenever one of them changes.",
   "Search = normalize(keyword), then search_text ILIKE '%keyword%' using the trigram index."])

H(3, "5.3 Security Design")
B(["Sign-in only with Google; after the callback the email must be one of the two allowed emails, otherwise the session is ended and MSG01 is shown (BR-01).",
   "Sessions are httpOnly, secure cookies managed by @supabase/ssr; the Middleware refreshes them.",
   "Every database query from a request uses the user's JWT, so RLS applies (2.10). The service-role key exists only in the server environment and is used only by the job.",
   "/api/jobs/dispatch accepts only requests that carry the job secret.",
   "Every request DTO is validated with Zod; writes always filter by owner_id = signed-in user.",
   "VAPID private key, job secret and service-role key are environment variables on Vercel and are never sent to the client."])
H(3, "5.4 Offline and Caching Design")
B(["Service Worker (Serwist): precaches the app shell; navigation requests are served from cache when offline.",
   "Data: the TanStack Query cache is persisted to IndexedDB after each successful load and restored when the app starts, with the time it was saved (MSG05).",
   "Writes: every mutation checks navigator.onLine and shows MSG04 or MSG21 when offline; nothing is queued (BR-36).",
   "When the online event fires, visible queries are fetched again."])
H(3, "5.5 Error Handling")
TAB(["Situation", "HTTP status", "Error", "Shown to the user"], [
    ["Invalid request body (missing title, end before start, minutes out of range)", "400", "ValidationError", "MSG02, MSG03 or MSG19 under the field"],
    ["No session or expired session", "401", "UnauthorizedError", "Redirect to Login"],
    ["Write on the partner's data", "403", "ForbiddenError", "Toast MSG18"],
    ["Row not found or not visible (deleted, private)", "404", "NotFoundError", "Back to the list"],
    ["Network unavailable", "-", "-", "MSG04 or MSG21"],
    ["Unexpected server error", "500", "Error", "Generic error toast; optimistic changes rolled back"],
], "Error handling", [2.4, 0.8, 1.3, 1.8])

# ====================================================================== rendering
doc = Document(SRC)
body = doc.element.body

# cover texts
for p in doc.paragraphs[:20]:
    for r in p.runs:
        if "Report 3" in r.text:
            r.text = "Report 4 - SOFTWARE DESIGN DOCUMENT"
for sec in doc.sections:
    for part in (sec.header, sec.footer):
        for p in part.paragraphs:
            for r in p.runs:
                if "Software Requirement Specification" in r.text:
                    r.text = r.text.replace("Software Requirement Specification", "Software Design Document")

# templates from the SRS
src_paras = doc.paragraphs
BULLET_PPR = None
for p in src_paras:
    if p.style.name == "List Paragraph" and p._p.pPr is not None and p._p.pPr.numPr is not None:
        BULLET_PPR = copy.deepcopy(p._p.pPr); break
TOC_IDX = [i for i, p in enumerate(src_paras) if p.text.strip() == "Table of Contents"][0]
first_h = [p for p in src_paras if p.style.name == "Heading 1"][0]

# remove everything from the old TOC entries to the end (keep sectPr)
children = list(body)
start = children.index(src_paras[TOC_IDX + 1]._p)
sectPr = body.find(qn("w:sectPr"))
for el in children[start:]:
    if el is not sectPr:
        body.remove(el)

def add_par(style=None):
    p = doc.add_paragraph(style=style)
    return p

def toc_field():
    p = add_par()
    r = p.add_run()
    for tag, attr in (("w:fldChar", "begin"),):
        e = OxmlElement(tag); e.set(qn("w:fldCharType"), attr); r._r.append(e)
    it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = 'TOC \\o "1-3" \\h \\z \\u'; r._r.append(it)
    e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), "separate"); r._r.append(e)
    r2 = p.add_run("Right-click and choose Update Field to refresh the table of contents.")
    r3 = p.add_run(); e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), "end"); r3._r.append(e)
    # page break after TOC
    pb = add_par(); pb.add_run().add_break(__import__("docx").enum.text.WD_BREAK.PAGE)

toc_field()
# ask Word to update fields when the file opens
st = doc.settings.element
uf = OxmlElement("w:updateFields"); uf.set(qn("w:val"), "true"); st.append(uf)

def set_spacing(p, after=120, line=300, align=None):
    pPr = p._p.get_or_add_pPr()
    sp = OxmlElement("w:spacing"); sp.set(qn("w:after"), str(after)); sp.set(qn("w:line"), str(line)); sp.set(qn("w:lineRule"), "auto")
    pPr.append(sp)
    if align:
        jc = OxmlElement("w:jc"); jc.set(qn("w:val"), align); pPr.append(jc)

def para(text, bold=False, italic=False, align="both", size=None):
    p = add_par()
    set_spacing(p, 120, 300, align)
    r = p.add_run(text); r.bold = bold; r.italic = italic
    if size: r.font.size = Pt(size)
    return p

def bullets(items):
    for it in items:
        p = add_par(style="List Paragraph")
        if BULLET_PPR is not None:
            old = p._p.pPr
            if old is not None:
                p._p.remove(old)
            p._p.insert(0, copy.deepcopy(BULLET_PPR))
        p.add_run(it)

def caption(text):
    p = add_par()
    set_spacing(p, 200, 300, "center")
    r = p.add_run(text); r.italic = True; r.font.size = Pt(11)

def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    sh = OxmlElement("w:shd"); sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), fill); tcPr.append(sh)

def borders(cell):
    tcPr = cell._tc.get_or_add_tcPr()
    b = OxmlElement("w:tcBorders")
    for s in ("top", "left", "bottom", "right"):
        e = OxmlElement(f"w:{s}"); e.set(qn("w:val"), "single"); e.set(qn("w:sz"), "4"); e.set(qn("w:space"), "0"); e.set(qn("w:color"), "808080"); b.append(e)
    tcPr.append(b)

def cell_text(cell, text, bold=False, size=10):
    cell.text = ""
    lines = str(text).split("\n")
    p = cell.paragraphs[0]
    for i, ln in enumerate(lines):
        if i:
            p = cell.add_paragraph()
        pPr = p._p.get_or_add_pPr()
        sp = OxmlElement("w:spacing"); sp.set(qn("w:after"), "20"); sp.set(qn("w:line"), "252"); sp.set(qn("w:lineRule"), "auto"); pPr.append(sp)
        r = p.add_run(ln); r.bold = bold; r.font.size = Pt(size)

def table(header, rows, widths=None, header_fill="F6C1B8"):
    t = doc.add_table(rows=1 + len(rows), cols=len(header))
    t.autofit = False
    tot = 6.27
    if not widths:
        widths = [tot / len(header)] * len(header)
    s = sum(widths); widths = [w * tot / s for w in widths]
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]; cell_text(c, h, True); shade(c, header_fill); borders(c)
    trPr = t.rows[0]._tr.get_or_add_trPr(); th = OxmlElement("w:tblHeader"); trPr.append(th)
    for ri, row in enumerate(rows, 1):
        for ci, v in enumerate(row):
            c = t.rows[ri].cells[ci]; cell_text(c, v); borders(c)
    for row in t.rows:
        for i, c in enumerate(row.cells):
            c.width = Inches(widths[i])
    grid = t._tbl.tblGrid
    for i, gc in enumerate(grid.findall(qn("w:gridCol"))):
        gc.set(qn("w:w"), str(int(widths[i] * 1440)))
    tblPr = t._tbl.tblPr
    for old in tblPr.findall(qn("w:tblW")) + tblPr.findall(qn("w:tblLayout")):
        tblPr.remove(old)
    lay = OxmlElement("w:tblLayout"); lay.set(qn("w:type"), "fixed"); tblPr.append(lay)
    tw = OxmlElement("w:tblW"); tw.set(qn("w:w"), str(int(sum(widths) * 1440))); tw.set(qn("w:type"), "dxa"); tblPr.append(tw)
    return t

def keep_last(t):
    for c in t.rows[-1].cells:
        for p in c.paragraphs:
            p.paragraph_format.keep_with_next = True
    return t

def spec_table(rows):
    t = table(["No", "Name", "Description"], [], [0.5, 1.8, 4.0])
    for r in rows:
        cells = t.add_row().cells
        for ci, v in enumerate(r):
            cell_text(cells[ci], v, bold=(r[0] == "" and ci == 1)); borders(cells[ci])
            if r[0] == "":
                shade(cells[ci], "FBE3DE")
        for i, w in enumerate([0.5, 1.8, 4.0]):
            cells[i].width = Inches(w * 6.27 / 6.3)
    return t

# portrait / landscape handling
PORT = (6.27, 8.3)    # usable inches
LAND = (9.69, 5.6)
cur_land = False

def new_section(land):
    global cur_land
    sec = doc.add_section(WD_SECTION.NEW_PAGE)
    w, h = sec.page_width, sec.page_height
    if land and w < h or (not land and w > h):
        sec.page_width, sec.page_height = h, w
    sec.orientation = WD_ORIENT.LANDSCAPE if land else WD_ORIENT.PORTRAIT
    cur_land = land

FORCED = None
def figure(name, cap, label=None):
    path = f"{DIA}/{name}.png"
    w, h = Image.open(path).size
    nat_w, nat_h = w / 150, h / 150
    def scale(box):
        return min(box[0] / nat_w, box[1] / nat_h, 1.0)
    sp, sl = scale(PORT), scale(LAND)
    land = sl > sp * 1.3
    if FORCED is not None:
        land = FORCED
    elif land != cur_land:
        new_section(land)
    if label:
        lp = para(label, bold=True, align="left")
        lp.paragraph_format.keep_with_next = True
    box = LAND if land else PORT
    s = scale(box)
    p = add_par(); set_spacing(p, 60, 240, "center")
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(path, width=Inches(nat_w * s))
    caption(cap)
    if land and FORCED is None:
        new_section(False)

# numbering
figs, tabs = [], []
for op in OPS:
    if op[0] == "fig":
        figs.append(op[2])
    elif op[0] == "table":
        tabs.append(op[3])
    elif op[0] == "spec":
        tabs.append(op[2])

fn = tn = 0
for op in OPS:
    k = op[0]
    if k == "h":
        if op[1] == 1 and op[2].startswith("II."):
            pass
        doc.add_paragraph(op[2], style=f"Heading {op[1]}")
    elif k == "p":
        kw = op[2]
        para(op[1], bold=kw.get("bold", False), italic=kw.get("italic", False))
    elif k == "label":
        para(op[1], bold=True, align="left")
    elif k == "bullets":
        bullets(op[1])
    elif k == "fig":
        fn += 1
        figure(op[1], f"Figure {fn}: {op[2]}", op[3])
    elif k == "table":
        tn += 1
        keep_last(table(op[1], op[2], op[4]))
        caption(f"Table {tn}: {op[3]}")
    elif k == "spec":
        tn += 1
        keep_last(spec_table(op[1]))
        caption(f"Table {tn}: {op[2]}")
    elif k == "orient":
        if op[1] != cur_land:
            new_section(op[1])
        FORCED = op[1] if op[1] else None
    elif k == "list_figures":
        table(["No.", "Figure title"], [[f"Figure {i}", t] for i, t in enumerate(figs, 1)], [1.0, 5.3])
    elif k == "list_tables":
        table(["No.", "Table title"], [[f"Table {i}", t] for i, t in enumerate(tabs, 1)], [1.0, 5.3])

# the list tables themselves are not numbered; keep sectPr last
body.remove(sectPr); body.append(sectPr)
doc.save(OUT)
print("saved", OUT, "figures", fn, "tables", tn)
