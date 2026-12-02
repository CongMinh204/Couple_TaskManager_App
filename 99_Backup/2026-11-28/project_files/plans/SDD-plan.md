# Plan tài liệu SDD (Report 4 – Software Design Document) cho Cúp pồ

**File này là gì:** bản kế hoạch để aiden duyệt TRƯỚC khi viết tài liệu (quy tắc project: nội dung mới phải được duyệt). Không phải tài liệu nộp. Sau khi duyệt, tài liệu thật viết bằng **tiếng Anh**, định dạng .docx, lưu ở `D:\SelfTaught\Code\Couple_TaskManager_App\03_SDS\`.

Trạng thái: **bản 2 (2026-11-27), chờ aiden duyệt.** Bản 2 bám sát Report 4 của nhóm G25 (Child Guard / SBSS) và trả lời câu hỏi: kiến trúc FE và BE, công nghệ, các class, FE và BE tương tác ra sao.

Nguồn đã đọc: Report 4 template (trống), Report 4 G25 (đầy đủ), phần SDD trong báo cáo tổng hợp SBSS, CupPo_Report3_SRS.docx (38 UC, SC-01..SC-15, 13 Non-UI function, ERD 11 thực thể), context-diagram.md, sequence-diagram.md.

---

## A. Mục lục tài liệu (bám theo Report 4 G25)

```
Trang bìa, Table of Contents
I.  Record of Changes
II. Definitions
    1. Acronyms                      (SDD, SRS, API, PWA, RLS, JWT, VAPID, DTO, UTC...)
    2. List of Figures and Tables
       2.1 List of Figures
       2.2 List of Tables
    3. Legend
       3.1 Package Diagram           (<<import>>, <<uses>>)
       3.2 Class Diagram             (quan hệ, ký hiệu + - # ~, generic)
       3.3 Sequence Diagram          (Actor, Participant, Activation, Call, Return nét đứt, Self, Alt, Loop, Opt)
       3.4 Database Design           (PK, FK, crow's foot)
III. Software Design Document
    1. System Design
       1.1 System Architecture
           1.1.1 Technology Architecture Diagram   (+ 6 bảng công nghệ, xem mục B)
           1.1.2 Software Architecture Diagram     (+ 7 lớp, xem mục C)
       1.2 Package Diagram
           1.2.1 Frontend Package Diagram
           1.2.2 Backend Package Diagram
    2. Database Design
       Overall diagram + 5 sơ đồ con theo miền + bảng mô tả bảng + bảng cột từng bảng + RLS
    3. Detailed Design
       Overall Class Diagram
       3.x <Tính năng> → 3.x.y <Luồng>: Class diagram + Sequence diagram (mục E)
    4. Class Specification
       4.1 Controller   4.2 Service   4.3 Data Transfer Objects (DTOs)
    5. Other Design Specifications   (state-chart, thuật toán; G25 không có nhưng template có, CupPo cần)
```

---

## B. Công nghệ (mục 1.1.1, viết thành các bảng Component / Technology / Description / Purpose như G25)

CupPo là **một dự án Next.js duy nhất** chứa cả FE và BE (BE là các API route chạy serverless trên Vercel), cộng với Supabase làm database và đăng nhập.

**Frontend Layer**
| Thành phần | Công nghệ | Mục đích |
|---|---|---|
| Next.js 16 (App Router, bên trong là React 19) | Framework web | Giao diện 5 tab, chạy tốt trên điện thoại và máy tính |
| TypeScript 7 | Ngôn ngữ có kiểu | Dùng chung kiểu dữ liệu (DTO) giữa FE và BE, ít lỗi |
| Tailwind CSS v4 | CSS | Responsive, sáng/tối, 5 màu nhấn |
| shadcn/ui (Radix) | Thư viện component | Dialog, sheet, tabs, có hỗ trợ bàn phím/accessibility |
| TanStack Query v5 | Quản lý dữ liệu từ server | Cache, tự tải lại, cập nhật lạc quan (optimistic), dùng cho Hoàn tác |
| Serwist | Service Worker / PWA | Cài lên màn hình chính, chạy offline, nhận push |
| IndexedDB (thư viện idb) | Lưu trên thiết bị | Giữ dữ liệu đã tải để xem offline |
| Recharts | Biểu đồ | Màn Thống kê và So sánh 2 người |
| JSZip + PapaParse | Tạo file | Xuất JSON / CSV nén zip ngay trên thiết bị |

**Backend Layer**
| Thành phần | Công nghệ | Mục đích |
|---|---|---|
| Next.js Route Handlers (`app/api/...`) | API REST | Lớp Controller, nhận request từ giao diện |
| Next.js Middleware | Kiểm tra phiên | Làm mới phiên đăng nhập, chặn người chưa đăng nhập |
| Zod | Kiểm tra dữ liệu | Validate request trước khi vào Service |
| supabase-js + @supabase/ssr | Truy cập DB | Gọi Postgres bằng JWT của người dùng (RLS áp dụng) |
| web-push (Node) | Gửi Web Push | Gửi nhắc giờ và "Hết giờ" bằng khóa VAPID |
| date-fns + date-fns-tz | Thời gian | Đổi múi giờ, tính "hôm nay", lần lặp tiếp theo |

**Database Layer**
| Thành phần | Công nghệ | Mục đích |
|---|---|---|
| Supabase Postgres | CSDL quan hệ | 11 bảng, lưu thời gian dạng UTC (timestamptz) |
| Row Level Security | Phân quyền trong DB | Chủ đọc/ghi; người kia chỉ đọc, không thấy việc riêng tư |
| pg_cron + pg_net | Lịch chạy | Mỗi phút gọi API gửi nhắc / báo hết giờ |

*Đã duyệt (27/11): tài liệu ghi phiên bản theo số chính (Next.js 16, React 19, TypeScript 7, Tailwind 4, TanStack Query 5, Serwist 9, Zod 4, supabase-js 2); số chi tiết khóa trong package.json.*

**Infrastructure** — Vercel (Hobby, HTTPS, deploy tự động từ GitHub), Supabase Cloud (Free).
**External Services** — Google OAuth (qua Supabase Auth), dịch vụ push của trình duyệt (FCM cho Chrome/Android, APNs cho Safari/iPhone, Mozilla).
**Dev tools** — GitHub (mã nguồn), ESLint + Prettier, Vitest (unit test), Playwright (E2E). *(G25 có bảng DevSecOps; CupPo chỉ cần bảng nhỏ.)*
**Communication Protocols** (bảng như G25): HTTPS 443 Trình duyệt ↔ Vercel; HTTPS Vercel ↔ Supabase (REST/PostgREST + JWT); OAuth 2.0 Trình duyệt ↔ Google; Web Push (HTTP/2 + VAPID) Vercel → Push service → Service Worker; pg_net HTTPS Supabase → Vercel `/api/jobs/dispatch` (có khóa bí mật).

---

## C. Kiến trúc phần mềm (mục 1.1.2, 7 lớp giống G25)

Kiến trúc phân lớp (Layered). Lý do: dự án 1 người làm, cần dễ hiểu và khớp quy tắc vẽ sequence View → Controller → Service → Entity. Đánh đổi: các lớp gắn chặt hơn Clean Architecture, chấp nhận được với quy mô 2 người dùng.

| Lớp | Trong CupPo là gì | Thành phần chính |
|---|---|---|
| 1. External Integrations | Dịch vụ ngoài | Google OAuth, Supabase Auth, Push services (FCM/APNs/Mozilla), pg_cron |
| 2. Client UI | Giao diện trên trình duyệt / PWA | Các View (màn SC-01..SC-15), hooks TanStack Query, ApiClient, Service Worker, OfflineStore (IndexedDB) |
| 3. Presentation API | Route Handlers = Controller | AuthController, TaskController, LabelController, CalendarController, PushController, TimerController, HabitController, StatisticsController, SettingsController, ExportController, JobController |
| 4. Business Logic | Service | AuthService, ProfileService, TaskService, RecurrenceService, ReminderService, SearchService, LabelService, CalendarService, PushService, ReminderDispatchService, TimerService, HabitService, StreakService, StatisticsService, SettingsService, ExportService |
| 5. Persistence | Truy cập DB | `SupabaseDb` (client supabase-js có kiểu, tương đương DbContext của G25), 2 loại: client theo JWT người dùng và client service-role chỉ cho job |
| 6. Shared | Dùng chung | TimeZoneUtil, DiacriticUtil, ApiResponse/ApiError, Zod schemas, AppConstants, Messages (thông báo tiếng Việt MSG-xx), VapidSettings, AppSettings |
| 7. Entities | Mô hình dữ liệu | User, Settings, Label, Task, Subtask, Recurrence, Reminder, TimerSession, Habit, HabitLog, PushSubscription + enum (Priority, TaskStatus, RepeatType, SessionType) |

---

## D. Package (mục 1.2)

**1.2.1 Frontend Package** (bảng No / Package / Description như G25)
`app/(auth)` trang đăng nhập · `app/(main)` 5 tab + chi tiết + cài đặt · `components` (theo tính năng: tasks/, calendar/, timer/, habits/, stats/, settings/, ui/) · `hooks` (useTasks, useHabits, useTimer...) · `services` (ApiClient gọi `/api/...`) · `types` (DTO dùng chung) · `schemas` (Zod cho form) · `lib/offline` (IndexedDB) · `lib/export` · `sw` (service worker) · `constants`.

**1.2.2 Backend Package**
`app/api/**/route.ts` (Controllers) · `server/services` · `server/persistence` (SupabaseDb) · `server/entities` (+ enums, kiểu sinh từ Supabase) · `server/dtos` · `server/validators` (Zod) · `server/jobs` · `shared/utils` · `shared/constants` · `shared/errors` · `supabase/migrations` (SQL tạo bảng, RLS, pg_cron).

Quy ước tên: package chữ thường; class PascalCase với hậu tố `View`, `Controller`, `Service`, `Dto`/`Request`; bảng DB snake_case số nhiều.

---

## E. Danh sách class dự kiến theo tính năng

Mỗi luồng ở mục 3 có class diagram chỉ chứa các class của luồng đó + sequence diagram 5 lớp (Actor → View «boundary» → Controller «control» → Service → Entity; mũi tên là lời gọi hàm, return nét đứt).

| Tính năng | View (Client UI) | Controller | Service | Entity | DTO |
|---|---|---|---|---|---|
| Account | LoginView, AppShellView (nút đổi sang xem người kia) | AuthController | AuthService, ProfileService | User, Settings | LoginCallbackRequest, SessionUserDto |
| Tasks | TodayView, TaskDetailView, TaskFormView, SearchView | TaskController | TaskService, RecurrenceService, ReminderService, SearchService | Task, Subtask, Recurrence, Reminder | CreateTaskRequest, UpdateTaskRequest (scope: this/series), TaskQuery, TaskDto, SubtaskDto, DeleteTaskRequest |
| Labels | LabelManagementView | LabelController | LabelService | Label | LabelRequest, LabelDto |
| Calendar | CalendarView, DayScheduleView | CalendarController | CalendarService (dùng TaskService) | Task | CalendarQuery, CalendarDayDto |
| Reminders | NotificationSettingView, ServiceWorker (nhận push) | PushController, JobController | PushService, ReminderDispatchService | Reminder, PushSubscription | PushSubscriptionRequest, PushPayloadDto |
| Timer | TimerView, FocusHistoryView | TimerController | TimerService | TimerSession, Task | StartTimerRequest, TimerSessionDto, FocusHistoryQuery |
| Habits | HabitListView, HabitFormView, HabitDetailView | HabitController | HabitService, StreakService | Habit, HabitLog | HabitRequest, CheckInRequest, HabitDto, HabitDetailDto |
| Statistics | StatisticsView, CompareView | StatisticsController | StatisticsService | Task, TimerSession, HabitLog | StatisticsQuery, StatisticsDto, CompareDto |
| Settings | SettingsView | SettingsController | SettingsService | Settings, Task | SettingsRequest, SettingsDto |
| Offline & Export | ExportView, OfflineBanner | ExportController | ExportService | (tất cả bảng của người dùng) | ExportDataDto |

Dự kiến khoảng **11 Controller, 16 Service, 11 Entity, khoảng 30 DTO.**

---

## F. FE và BE tương tác thế nào (viết trong 1.1.2, minh họa bằng sequence ở mục 3)

1. **Request / response chung**: View → hook (TanStack Query) → ApiClient `fetch('/api/...')` kèm cookie phiên → Middleware làm mới phiên → Controller validate bằng Zod → Service xử lý nghiệp vụ → SupabaseDb (JWT người dùng, RLS lọc lần hai) → trả `ApiResponse<T>` dạng JSON. Lỗi trả mã 400/401/403/404/500 kèm mã thông báo MSG-xx của SRS.
2. **Đăng nhập Google**: LoginView → Supabase Auth → Google → về `/auth/callback` → AuthController đổi code lấy phiên → AuthService kiểm tra email thuộc 2 email cho phép (không thuộc: đăng xuất, báo lỗi) → lần đầu ProfileService tạo hồ sơ và cài đặt mặc định. Phiên lưu trong cookie httpOnly.
3. **Xem của người kia**: cùng API, thêm `ownerId`. Service thấy người xem khác chủ → chỉ đọc, bỏ việc riêng tư (RLS cũng chặn). Mọi lệnh ghi trả 403.
4. **Offline / PWA**: Service Worker lưu sẵn khung app; dữ liệu GET lần cuối giữ trong IndexedDB. Mất mạng: hiển thị dữ liệu đã lưu, khóa nút sửa, hiện thông báo. Có mạng lại: tự tải lại.
5. **Nhắc giờ (Web Push)**: bật thông báo → Service Worker đăng ký push với khóa VAPID → `POST /api/push-subscriptions`. Khi lưu việc, ReminderService tính `remind_at` (UTC). Mỗi phút pg_cron gọi `/api/jobs/dispatch` → JobController → ReminderDispatchService lấy nhắc đến hạn → web-push gửi đến mọi thiết bị của chủ → đánh dấu đã gửi, xóa đăng ký lỗi 404/410. Cùng job báo "Hết giờ" cho phiên hẹn giờ. Service Worker hiện thông báo; bấm vào mở đúng việc.
6. **Múi giờ**: DB lưu UTC; mỗi người có `time_zone` trong Settings. Service tính "hôm nay", quá hạn, đúng hạn, thống kê theo múi giờ của chủ việc. API trả giờ UTC; giao diện đổi sang múi giờ người đang xem (TimeZoneUtil).
7. **Xóa + Hoàn tác**: giao diện ẩn việc ngay, chờ khoảng 5 giây rồi mới gọi `DELETE`; bấm Hoàn tác thì hủy, không gọi API.

---

## G. Database Design (mục 2, theo G25)
Sơ đồ tổng + 5 sơ đồ con, mỗi sơ đồ có đoạn giải thích: (1) Identity & Settings: users, settings, push_subscriptions; (2) Tasks: tasks, subtasks, recurrences, labels; (3) Reminders: reminders; (4) Timer: timer_sessions; (5) Habits: habits, habit_logs. Sau đó bảng mô tả 11 bảng, bảng cột từng bảng (No / Field / PK / FK / UN / NN / Description), enum, index, và bảng RLS policy.

## H. Detailed Design (mục 3), khoảng 22 luồng
- 3.1 Account: Sign in; Sign out; Switch to partner view
- 3.2 Tasks: View task list; Create task; Edit task (chỉ lần này / cả chuỗi); Complete task; Delete + Undo; Tick sub-task; Search không dấu
- 3.3 Labels: Manage labels
- 3.4 Calendar: View calendar / day schedule
- 3.5 Reminders: Enable notifications; Dispatch due reminders; Open task from notification
- 3.6 Timer: Run session; Notify session end; View / delete history
- 3.7 Habits: Create/Edit habit; Check in (kể cả ngày đã qua); Archive / delete
- 3.8 Statistics: View statistics; Compare 2 people
- 3.9 Settings: Change settings; Bulk delete completed
- 3.10 Offline & Export: Export data; View offline

## I. Class Specification (mục 4, đúng format G25)
- 4.1 Controller, 4.2 Service: bảng No / Name / Description, phần Attributes (Visibility, Type, Purpose) và Methods (Visibility, Return, Purpose, Parameters).
- 4.3 DTOs: bảng No / Name / Type / Visibility / Purpose.
- Tên hàm trùng với sequence, ví dụ `TaskService.completeTask(taskId: string, userId: string): Promise<TaskDto>`.

## J. Other Design Specifications (mục 5)
State-chart: Task, TimerSession, Reminder, Habit. Thuật toán: lần lặp tiếp (ngày 31 → cuối tháng), đúng hạn, giờ nhắc (cả ngày dùng 9:00), chuỗi thói quen, múi giờ, bỏ dấu tiếng Việt.

---

## Các điểm cần aiden quyết

Từ bản 1 (chưa trả lời):
1. Next.js + TypeScript. *Đề xuất: đồng ý (bản 2 chốt cụ thể Next.js 16, giống G25).*
2. Mọi đọc/ghi đi qua API của app, RLS là lớp bảo vệ thứ hai. *Đề xuất: đồng ý.*
3. pg_cron gọi `/api/jobs/dispatch` mỗi phút. *Đề xuất: đồng ý.*
4. Class Specification: chỉ Controller, Service, DTO (giống G25, bỏ View). *Đề xuất: đồng ý.*
5. Vẽ bằng PlantUML, mã nguồn để trong `03_SDS/diagrams/`. *Đề xuất: đồng ý.*
6. File `03_SDS/CupPo_Report4_SDD.docx`. *Đề xuất: đồng ý.*
7. Khoảng 22 luồng thay vì 38. *Đề xuất: đồng ý.*

Mới ở bản 2:
8. **Bỏ Component Diagram và Deployment Diagram** của template trống, vì G25 không có và Technology Architecture Diagram + bảng giao thức đã thể hiện việc triển khai. *Đề xuất: bỏ.*
9. **Mỗi luồng có class diagram riêng** (giống G25, khoảng 22 class diagram + 22 sequence + 1 overall) hay mỗi tính năng một class diagram (10 hình)? *Đề xuất: theo G25, mỗi luồng một hình.*
10. **Thư viện giao diện**: shadcn/ui (G25 dùng HeroUI). *Đề xuất: shadcn/ui*, nhẹ và dễ chỉnh theo bộ màu riêng.
11. **Không tách lớp Repository** (G25 có Repository + UnitOfWork). Lớp Persistence của CupPo chỉ là `SupabaseDb`, vẫn giữ đúng quy tắc sequence 5 lớp đã chốt. *Đề xuất: không tách.*
