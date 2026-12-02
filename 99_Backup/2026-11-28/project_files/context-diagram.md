# Context Diagram: Cúp pồ todolist app

Sơ đồ ngữ cảnh (mức 0) cho thấy hệ thống là một khối duy nhất ở giữa, cùng mọi tác nhân bên ngoài trao đổi dữ liệu với nó. Phần bên trong hệ thống (các tab, cơ sở dữ liệu, hàng đợi nhắc) được vẽ ở mục 2 để dễ đọc hơn.

## 1. Sơ đồ ngữ cảnh

```mermaid
flowchart LR
    U1["👤 aiden<br/>(chủ dữ liệu của mình,<br/>Asia/Saigon UTC+7)"]
    U2["👤 Người yêu<br/>(chủ dữ liệu của mình,<br/>Asia/Shanghai UTC+8)"]

    SYS(["🗂️ Cúp pồ todolist app<br/>PWA quản lý việc cho 2 người"])

    GOOGLE["🔐 Google OAuth"]
    SUPA[("🗄️ Supabase<br/>Auth + Postgres + RLS")]
    PUSH["🔔 Dịch vụ Web Push<br/>của trình duyệt<br/>(FCM / Mozilla / Apple)"]
    VERCEL["☁️ Vercel<br/>host web + hàm server/cron"]
    FILE["📄 File xuất<br/>JSON / CSV"]

    U1 -- "thêm/sửa/xóa việc, thói quen,<br/>phiên hẹn giờ, cài đặt của mình" --> SYS
    SYS -- "danh sách việc, lịch, thống kê,<br/>xem chỉ-đọc dữ liệu người kia" --> U1
    U2 -- "thêm/sửa/xóa việc, thói quen,<br/>phiên hẹn giờ, cài đặt của mình" --> SYS
    SYS -- "danh sách việc, lịch, thống kê,<br/>xem chỉ-đọc dữ liệu người kia" --> U2

    SYS -- "yêu cầu đăng nhập" --> GOOGLE
    GOOGLE -- "mã xác thực + email" --> SYS

    SYS -- "đọc/ghi dữ liệu (kèm JWT)" --> SUPA
    SUPA -- "dữ liệu đã lọc theo RLS<br/>(ẩn việc riêng tư của người kia)" --> SYS

    VERCEL -- "phục vụ ứng dụng,<br/>chạy cron gửi nhắc" --> SYS
    SYS -- "gửi thông báo đã ký VAPID" --> PUSH
    PUSH -- "thông báo nhắc / hết giờ<br/>(chỉ tới chủ việc)" --> U1
    PUSH -- "thông báo nhắc / hết giờ<br/>(chỉ tới chủ việc)" --> U2

    SYS -- "tạo file dữ liệu của người yêu cầu" --> FILE
    FILE -- "tải về máy" --> U1
    FILE -- "tải về máy" --> U2
```

## 2. Nhìn gần hơn vào trong hệ thống

```mermaid
flowchart TB
    subgraph Client["Thiết bị người dùng (điện thoại / máy tính)"]
        UI["Giao diện PWA<br/>Hôm nay · Lịch · Hẹn giờ · Thống kê · Thói quen · Cài đặt"]
        SW["Service Worker<br/>cache offline + nhận push"]
        IDB[("Cache cục bộ<br/>IndexedDB")]
        UI <--> SW
        SW <--> IDB
    end

    subgraph Vercel["Vercel"]
        WEB["Trang web tĩnh + API routes"]
        CRON["Cron mỗi phút:<br/>quét nhắc đến hạn,<br/>phiên hẹn giờ hết giờ"]
    end

    subgraph Supabase["Supabase"]
        AUTH["Auth (Google)<br/>+ danh sách 2 email cho phép"]
        DB[("Postgres<br/>tasks, subtasks, labels, habits,<br/>habit_logs, focus_sessions,<br/>settings, push_subscriptions,<br/>reminders")]
        RLS{{"Row Level Security<br/>chủ: đọc/ghi<br/>người kia: chỉ đọc, bỏ việc riêng tư"}}
        AUTH --> RLS --> DB
    end

    GOOGLE["Google OAuth"]
    PUSH["Dịch vụ Web Push"]

    UI -- "HTTPS + JWT" --> RLS
    UI -- "tải ứng dụng" --> WEB
    AUTH <--> GOOGLE
    CRON -- "đọc reminders đến hạn<br/>(service role)" --> DB
    CRON -- "gửi push" --> PUSH
    PUSH --> SW
```

## 3. Mô tả tác nhân bên ngoài

| Tác nhân | Vai trò | Dữ liệu vào hệ thống | Dữ liệu ra khỏi hệ thống |
|---|---|---|---|
| aiden | Người dùng 1. Toàn quyền với dữ liệu của mình, chỉ xem dữ liệu người kia. | Việc, việc con, nhãn, thói quen, lượt chấm, phiên tập trung, cài đặt, múi giờ | Màn hình các tab, thống kê riêng và so sánh, thông báo nhắc của chính mình |
| Người yêu | Người dùng 2, quyền đối xứng với aiden. | Như trên | Như trên |
| Google OAuth | Xác thực danh tính. | Mã xác thực, email, tên, ảnh đại diện | Yêu cầu đăng nhập |
| Supabase | Lưu trữ, xác thực, phân quyền (RLS). | Dữ liệu đã lọc theo quyền | Lệnh đọc/ghi kèm JWT |
| Dịch vụ Web Push | Chuyển thông báo tới trình duyệt kể cả khi app đóng. Trên iPhone cần cài PWA vào màn hình chính. | Xác nhận đã nhận | Nội dung thông báo đã mã hóa |
| Vercel | Host giao diện, API routes và cron gửi nhắc. | — | Mã ứng dụng, lệnh chạy cron |
| File xuất | Bản sao dữ liệu của người yêu cầu dạng JSON/CSV. Chưa có nhập file. | — | File tải về |

## 4. Ranh giới và quy tắc chính

- Chỉ 2 email được phép đăng nhập. Email khác bị từ chối ngay sau bước Google.
- Không có giao việc cho nhau: mỗi bản ghi chỉ có một chủ (`owner_id`).
- Người kia xem được mọi tab nhưng chỉ đọc. Việc có cờ `is_private` không bao giờ được trả về cho người kia (lọc ở RLS, không lọc ở giao diện).
- Nhắc giờ chỉ gửi tới thiết bị của chủ việc, không nhắc người kia.
- Thời gian lưu ở UTC. Việc của ai tính theo múi giờ của người đó; khi xem chéo thì đổi sang giờ người xem.
- Offline: xem được từ cache, mọi thao tác sửa cần mạng.
