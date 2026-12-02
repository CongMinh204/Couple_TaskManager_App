# Sequence Diagrams: Cúp pồ todolist app

Mỗi mục là một luồng chính, gồm vài dòng mô tả và một sơ đồ Mermaid. Các ký hiệu tham gia dùng chung:

- **Người dùng**: aiden hoặc người yêu (chủ dữ liệu), **Người xem**: người còn lại khi xem chéo.
- **App**: giao diện PWA trên thiết bị. **SW**: Service Worker (cache offline, nhận push).
- **Auth**: Supabase Auth. **DB**: Supabase Postgres, mọi truy vấn đi qua RLS.
- **Cron**: hàm định kỳ trên Vercel (chạy mỗi phút). **Push**: dịch vụ Web Push của trình duyệt.

## Mục lục

1. [Đăng nhập Google](#1-đăng-nhập-google)
2. [Thêm / sửa việc](#2-thêm--sửa-việc)
3. [Hoàn thành việc lặp lại](#3-hoàn-thành-việc-lặp-lại)
4. [Xóa việc có Hoàn tác](#4-xóa-việc-có-hoàn-tác)
5. [Xem việc của người kia (lọc riêng tư)](#5-xem-việc-của-người-kia-lọc-riêng-tư)
6. [Đăng ký và gửi nhắc giờ bằng Web Push](#6-đăng-ký-và-gửi-nhắc-giờ-bằng-web-push)
7. [Phiên Pomodoro](#7-phiên-pomodoro)
8. [Chấm thói quen](#8-chấm-thói-quen)
9. [Xem thống kê và so sánh 2 người](#9-xem-thống-kê-và-so-sánh-2-người)
10. [Tìm kiếm không dấu](#10-tìm-kiếm-không-dấu)
11. [Xuất file JSON/CSV](#11-xuất-file-jsoncsv)
12. [Dùng khi offline](#12-dùng-khi-offline)

---

## 1. Đăng nhập Google

Người dùng bấm "Đăng nhập bằng Google". Supabase Auth đổi mã từ Google lấy phiên. Ngay sau đó hệ thống kiểm tra email có nằm trong danh sách 2 email được phép không; nếu không, phiên bị hủy và hiện thông báo từ chối. Lần đầu đăng nhập sẽ tạo hồ sơ và cài đặt mặc định (múi giờ, nhắc trước 9:00 cho việc cả ngày, thời lượng Pomodoro).

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant Auth as Supabase Auth
    participant G as Google OAuth
    participant DB as Supabase DB

    U->>App: Bấm "Đăng nhập bằng Google"
    App->>Auth: signInWithOAuth(google)
    Auth->>G: Chuyển hướng tới trang đăng nhập Google
    U->>G: Chọn tài khoản, đồng ý
    G-->>Auth: Mã xác thực + email
    Auth->>Auth: Kiểm tra email trong danh sách cho phép
    alt Email không được phép
        Auth-->>App: Từ chối, không tạo phiên
        App-->>U: "Tài khoản này không có quyền dùng app"
    else Email hợp lệ
        Auth-->>App: Phiên đăng nhập (JWT)
        App->>DB: Lấy hồ sơ và cài đặt của mình
        alt Lần đầu đăng nhập
            DB-->>App: Chưa có hồ sơ
            App->>DB: Tạo hồ sơ + cài đặt mặc định (múi giờ, 9:00, Pomodoro 25/5/15)
        end
        DB-->>App: Hồ sơ, cài đặt
        App-->>U: Mở tab Hôm nay
    end
```

## 2. Thêm / sửa việc

Người dùng điền form (tiêu đề, ghi chú, ngày, cả ngày hoặc giờ bắt đầu–kết thúc, nhắc trước, lặp lại, ưu tiên, một nhãn, việc con, cờ riêng tư). App đổi giờ địa phương của chủ việc sang UTC trước khi lưu. Nếu có nhắc trước, hệ thống tính thời điểm nhắc (việc cả ngày tính từ giờ mặc định 9:00) và ghi vào bảng nhắc. Khi sửa, nhắc cũ được thay bằng nhắc mới.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Mở form Thêm/Sửa việc, nhập thông tin
    App->>App: Kiểm tra hợp lệ (tiêu đề bắt buộc, giờ kết thúc sau giờ bắt đầu)
    App->>App: Đổi ngày giờ theo múi giờ chủ việc sang UTC
    alt Có mạng
        App->>DB: upsert task + subtasks (owner_id = mình)
        DB->>DB: RLS: chỉ chủ được ghi
        opt Có nhắc trước
            DB->>DB: Tính remind_at (cả ngày: 9:00 trừ khoảng nhắc)
            DB->>DB: Xóa nhắc cũ chưa gửi, ghi nhắc mới
        end
        DB-->>App: Việc đã lưu
        App-->>U: Hiện việc ở nhóm Quá hạn / Hôm nay / Sắp tới
    else Mất mạng
        App-->>U: "Cần kết nối mạng để lưu", giữ nguyên form
    end
```

## 3. Hoàn thành việc lặp lại

Khi tick một việc lặp, hệ thống đánh dấu lần hiện tại là xong và ghi thời điểm hoàn thành (dùng cho % đúng hạn: xong trong ngày hạn theo múi giờ chủ việc). Sau đó tính lần kế tiếp theo quy tắc lặp (ngày, tuần, tháng; ngày 31 rơi về ngày cuối tháng). Nếu chuỗi đã đến ngày kết thúc hoặc đủ số lần thì không tạo thêm. Việc con được sao chép sang lần mới ở trạng thái chưa tick.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Tick hoàn thành việc lặp
    App->>DB: complete_task(task_id)
    DB->>DB: Đặt done = true, completed_at = now()
    DB->>DB: on_time = (ngày completed_at theo múi giờ chủ) <= ngày hạn
    DB->>DB: Tính ngày kế tiếp theo quy tắc lặp
    Note over DB: Lặp tháng ngày 31 → ngày cuối tháng (vd 30/4, 28 hoặc 29/2)
    alt Chưa tới ngày kết thúc và chưa đủ số lần
        DB->>DB: Tạo lần kế tiếp cùng series_id, sao chép việc con (chưa tick)
        DB->>DB: Tạo nhắc cho lần mới nếu có
        DB-->>App: Lần hiện tại đã xong + lần kế tiếp
        App-->>U: Gạch việc, hiện lần mới ở Sắp tới
    else Chuỗi đã kết thúc
        DB-->>App: Lần hiện tại đã xong, không có lần mới
        App-->>U: Gạch việc
    end
```

## 4. Xóa việc có Hoàn tác

Vuốt trái để xóa. Với việc lặp, app hỏi "Chỉ lần này" hay "Cả chuỗi". App ẩn việc ngay và hiện thanh Hoàn tác trong vài giây; chỉ khi hết thời gian mới gửi lệnh xóa hẳn lên server (không có thùng rác). Nếu người dùng bấm Hoàn tác, việc hiện lại và không có gì bị xóa.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Vuốt trái trên việc, bấm Xóa
    opt Việc lặp lại
        App-->>U: Hỏi "Chỉ lần này / Cả chuỗi"
        U->>App: Chọn phạm vi
    end
    App->>App: Ẩn việc khỏi danh sách
    App-->>U: Thanh "Đã xóa · Hoàn tác" (khoảng 5 giây)
    alt Bấm Hoàn tác
        U->>App: Hoàn tác
        App->>App: Hiện lại việc, hủy hẹn giờ xóa
    else Hết thời gian
        alt Chỉ lần này
            App->>DB: Xóa task_id, xóa nhắc và việc con của nó
        else Cả chuỗi
            App->>DB: Xóa mọi lần chưa xong cùng series_id và nhắc của chúng
        end
        DB-->>App: Đã xóa hẳn
    end
```

## 5. Xem việc của người kia (lọc riêng tư)

Người xem chuyển sang chế độ xem người kia ở bất kỳ tab nào. Truy vấn đi qua RLS: chỉ trả về việc không riêng tư của người kia. Giao diện ở chế độ chỉ đọc (không có nút tick, sửa, xóa, hẹn giờ). Giờ được đổi sang múi giờ của người xem.

```mermaid
sequenceDiagram
    autonumber
    actor V as Người xem
    participant App
    participant DB as Supabase DB

    V->>App: Chọn "Xem của người kia"
    App->>DB: select tasks where owner_id = người kia
    DB->>DB: RLS: owner_id = mình HOẶC (là cặp đôi VÀ is_private = false)
    DB-->>App: Chỉ việc không riêng tư của người kia
    App->>App: Đổi giờ từ UTC sang múi giờ người xem
    App-->>V: Danh sách chỉ đọc (ẩn nút tick, sửa, xóa, hẹn giờ)
    V->>App: Thử tick một việc (nếu gọi thẳng API)
    App->>DB: update task
    DB-->>App: Bị RLS từ chối
```

## 6. Đăng ký và gửi nhắc giờ bằng Web Push

Lần đầu bật nhắc, app xin quyền thông báo và lưu đăng ký push của thiết bị (trên iPhone phải cài PWA vào màn hình chính trước). Cron trên Vercel chạy mỗi phút, lấy các nhắc đến hạn và gửi qua dịch vụ Web Push tới mọi thiết bị của chủ việc, không gửi cho người kia. Đăng ký hết hạn (lỗi 404/410) được xóa.

```mermaid
sequenceDiagram
    autonumber
    actor U as Chủ việc
    participant App
    participant SW as Service Worker
    participant DB as Supabase DB
    participant Cron as Cron (Vercel)
    participant Push as Dịch vụ Web Push

    rect rgba(128,128,128,0.08)
    Note over U,DB: Đăng ký (một lần cho mỗi thiết bị)
    U->>App: Bật thông báo
    App->>U: Trình duyệt xin quyền thông báo
    U-->>App: Cho phép
    App->>SW: pushManager.subscribe(VAPID public key)
    SW-->>App: endpoint + khóa
    App->>DB: Lưu push_subscription (user_id = mình)
    end

    rect rgba(128,128,128,0.08)
    Note over Cron,U: Gửi nhắc (mỗi phút)
    Cron->>DB: Lấy reminders có remind_at <= now và chưa gửi
    DB-->>Cron: Danh sách nhắc + đăng ký của chủ việc
    loop Mỗi thiết bị của chủ việc
        Cron->>Push: Gửi thông báo đã ký VAPID
        alt Thành công
            Push->>SW: Thông báo
            SW-->>U: "Sắp tới: tên việc lúc giờ"
        else 404 hoặc 410
            Cron->>DB: Xóa đăng ký hết hạn
        end
    end
    Cron->>DB: Đánh dấu nhắc đã gửi
    end

    U->>SW: Chạm vào thông báo
    SW->>App: Mở Chi tiết việc
```

## 7. Phiên Pomodoro

Hẹn giờ tính theo mốc thời gian: server lưu thời điểm bắt đầu và thời điểm kết thúc dự kiến, app chỉ tính phần còn lại từ đồng hồ, nên vẫn đúng khi tắt tab hay khóa màn hình. Hết giờ, cron gửi push. Nếu app đang mở thì rung, phát âm và hiện hộp báo. Phiên được lưu vào lịch sử (kể cả không gắn việc). Sau 4 phiên tập trung là nghỉ dài; nếu bật tự chạy, phiên kế tiếp bắt đầu ngay.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB
    participant Cron as Cron (Vercel)
    participant Push as Dịch vụ Web Push

    U->>App: Chọn việc (tùy chọn), bấm Bắt đầu Pomodoro
    App->>DB: Tạo focus_session (task_id hoặc null, started_at, ends_at, loại)
    DB-->>App: session_id
    loop Khi app đang mở
        App->>App: Còn lại = ends_at - giờ hiện tại
    end
    Note over U,App: Người dùng có thể tắt tab hoặc khóa màn hình
    Cron->>DB: Lấy phiên có ends_at <= now, chưa báo
    Cron->>Push: Gửi "Hết giờ tập trung"
    Push-->>U: Thông báo
    Cron->>DB: Đánh dấu phiên hoàn thành, cộng thời gian vào việc
    U->>App: Mở lại app
    App->>DB: Lấy phiên hiện tại
    DB-->>App: Phiên đã xong
    App-->>U: Rung, phát âm, hộp báo (nếu app đang mở)
    App->>App: Đếm số phiên trong chu kỳ
    alt Đủ 4 phiên
        App-->>U: Đề xuất nghỉ dài
    else Chưa đủ
        App-->>U: Đề xuất nghỉ ngắn
    end
    opt Đã bật tự chạy phiên kế tiếp
        App->>DB: Tạo phiên nghỉ mới
    end
```

## 8. Chấm thói quen

Chấm thêm một lần (thói quen nhiều lần) hoặc một chạm (thói quen một lần) cho hôm nay hoặc một ngày đã qua (bổ sung không giới hạn). Ngày tính theo múi giờ chủ thói quen. Đạt hoặc vượt mục tiêu đều tính là xong (vd 10/8). Chuỗi được tính lại, bỏ qua ngày không áp dụng theo thứ.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Chạm chấm thói quen (hôm nay hoặc ngày đã qua trong lịch tháng)
    App->>DB: upsert habit_log (habit_id, ngày, count + 1)
    DB->>DB: done = count >= mục tiêu
    DB->>DB: Tính lại chuỗi hiện tại và dài nhất
    Note over DB: Duyệt lùi từng ngày, bỏ qua ngày không áp dụng theo thứ, chỉ dừng ở ngày áp dụng chưa xong
    DB-->>App: Số lần, trạng thái xong, chuỗi mới
    App-->>U: Cập nhật thẻ "hôm nay x/y", vd 10/8 vẫn hiện đã xong
```

## 9. Xem thống kê và so sánh 2 người

Mặc định xem thống kê của riêng mình. Chọn kỳ (7 ngày, Tháng, Năm) và có thể bật chế độ so sánh để vẽ 2 người cạnh nhau. Số liệu của người kia chỉ tính trên việc không riêng tư (RLS lọc trước khi tính). Mỗi người được tính theo múi giờ của chính họ.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Mở Thống kê, chọn kỳ (7 ngày / Tháng / Năm)
    App->>DB: get_stats(user = mình, kỳ, kỳ trước)
    DB->>DB: Đếm việc xong, % đúng hạn, ngày liên tiếp (ngày có ít nhất 1 việc xong), tổng phút tập trung
    DB->>DB: Gom theo ngày và theo nhãn (theo múi giờ của mình)
    DB-->>App: 4 ô + dữ liệu biểu đồ cột + phần theo nhãn
    App-->>U: Hiển thị thống kê của mình
    opt Bật chế độ So sánh
        U->>App: Bật "So sánh 2 người"
        App->>DB: get_stats(user = người kia, cùng kỳ)
        DB->>DB: RLS: bỏ việc riêng tư của người kia trước khi tính
        DB->>DB: Tính theo múi giờ của người kia
        DB-->>App: Số liệu người kia
        App-->>U: Biểu đồ 2 màu đặt cạnh nhau, 4 ô có cột so sánh
    end
```

## 10. Tìm kiếm không dấu

Từ khóa và dữ liệu đều được bỏ dấu tiếng Việt và chuyển chữ thường trước khi so (vd "di cho" khớp "Đi chợ"). Phạm vi: tiêu đề, ghi chú, tên nhãn, việc con. Có lọc Chưa xong/Đã xong/nhãn và lưu "Tìm gần đây" trên thiết bị.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Gõ từ khóa, chọn bộ lọc
    App->>App: Bỏ dấu + chữ thường (đ → d)
    App->>DB: search_tasks(q, trạng thái, nhãn)
    DB->>DB: So với cột đã bỏ dấu của tiêu đề, ghi chú, nhãn, việc con
    DB->>DB: RLS áp dụng như khi xem danh sách
    DB-->>App: Kết quả
    App->>App: Lưu từ khóa vào "Tìm gần đây" (cục bộ)
    App-->>U: Danh sách kết quả, tô sáng chỗ khớp
```

## 11. Xuất file JSON/CSV

Người dùng chỉ xuất được dữ liệu của chính mình (gồm cả việc riêng tư của mình). JSON chứa toàn bộ dữ liệu có cấu trúc; CSV tách theo bảng (việc, thói quen, phiên tập trung). File được tạo ngay trên thiết bị rồi tải về. Chưa có chức năng nhập.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant DB as Supabase DB

    U->>App: Cài đặt → Xuất dữ liệu, chọn JSON hoặc CSV
    App->>DB: Lấy mọi bản ghi có owner_id = mình
    DB-->>App: Việc, việc con, nhãn, thói quen, lượt chấm, phiên tập trung, cài đặt
    alt JSON
        App->>App: Ghép thành một file JSON
    else CSV
        App->>App: Tạo các file CSV theo bảng, nén thành zip
    end
    App-->>U: Tải file cup-po-export-ngày.json hoặc .zip
```

## 12. Dùng khi offline

Service Worker cache giao diện và lần dữ liệu tải gần nhất. Khi mất mạng, app hiện dữ liệu từ cache kèm biểu tượng "Đang offline" và khóa các nút sửa. Khi có mạng lại, app tải dữ liệu mới và cập nhật cache. Hẹn giờ vẫn đếm đúng khi offline vì tính theo mốc giờ đã lưu.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant App
    participant SW as Service Worker
    participant IDB as Cache cục bộ
    participant DB as Supabase DB

    U->>App: Mở app
    App->>SW: Tải giao diện
    SW-->>App: Giao diện từ cache
    App->>DB: Lấy dữ liệu mới
    alt Có mạng
        DB-->>App: Dữ liệu
        App->>IDB: Cập nhật cache
        App-->>U: Hiển thị bình thường
    else Mất mạng
        DB--xApp: Lỗi kết nối
        App->>IDB: Đọc dữ liệu đã cache
        IDB-->>App: Dữ liệu lần cuối (kèm thời điểm)
        App-->>U: Hiển thị + "Đang offline, cập nhật lúc giờ", khóa nút sửa
        U->>App: Thử tick hoặc sửa
        App-->>U: "Cần kết nối mạng để thay đổi"
    end
    Note over App,DB: Khi có mạng lại (sự kiện online)
    App->>DB: Tải lại dữ liệu
    DB-->>App: Dữ liệu mới
    App->>IDB: Cập nhật cache
    App-->>U: Mở khóa nút sửa
```
