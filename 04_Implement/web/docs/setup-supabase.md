# Hướng dẫn cài Supabase cho Cúp pồ

Làm hết trong khoảng 30–40 phút. Cuối cùng app chạy thật trên Vercel, đăng nhập bằng Google, có job chạy mỗi phút.

Thứ tự: **Supabase → đẩy database → Google OAuth → tạo khóa → Vercel → hoàn tất trong Supabase → kiểm tra**.

> **Không gửi khóa bí mật** (database password, Secret key, `VAPID_PRIVATE_KEY`, `JOB_SECRET`, Google client secret) vào chat, vào issue hay vào Git. Nếu cần gửi ảnh chụp màn hình, che các giá trị này trước.

---

## 0. Chuẩn bị

| Cần có | Kiểm tra |
|---|---|
| Node.js 22 trở lên | `node -v` |
| Git | `git --version` |
| Tài khoản GitHub có quyền vào repo `CongMinh204/Couple_TaskManager_App` | |
| Tài khoản Google (để tạo OAuth) | |

Trên Windows, các lệnh bên dưới chạy được trong PowerShell.

Lấy mã nguồn về máy:

```bash
git clone https://github.com/CongMinh204/Couple_TaskManager_App.git
```

```bash
cd Couple_TaskManager_App/04_Implement/web
```

```bash
npm install
```

> Đến khi code được merge vào `main`, chuyển sang nhánh `claude/hopeful-bell-uac71p` trước khi `npm install`:
> `git checkout claude/hopeful-bell-uac71p`

---

## 1. Tạo project Supabase

1. Vào https://supabase.com, đăng nhập, bấm **New project**.
2. Điền các ô:
   - **Name**: `cuppo`
   - **Database password**: bấm *Generate*, rồi **lưu lại vào trình quản lý mật khẩu**. Bước 2 cần đến.
   - **Region**: **Southeast Asia (Singapore)**, gần Việt Nam nhất.
   - **Plan**: Free.
3. Đợi khoảng 2 phút cho project khởi tạo xong.
4. Vào **Project Settings → General** và ghi lại **Project ID**, ví dụ `abcdefghijklmnop`. Từ đây trở đi gọi là `<PROJECT_ID>`.

---

## 2. Đẩy cấu trúc database lên

Bước này chạy trong thư mục `04_Implement/web`.

```bash
npx supabase login
```

Trình duyệt mở ra, bạn bấm đồng ý.

```bash
npx supabase link --project-ref <PROJECT_ID>
```

Lệnh này hỏi **Database password** đã lưu ở bước 1.

```bash
npx supabase db push
```

Lệnh liệt kê các migration rồi hỏi xác nhận; gõ `Y`. Bạn sẽ thấy 7 file:

| Migration | Nội dung |
|---|---|
| `20261220000000_job_scheduler` | pg_cron + pg_net, job gọi `/api/jobs/dispatch` mỗi phút |
| `20261220000100_phase0_spike` | Bảng thử nghiệm phase 0 (sẽ xóa trước M6) |
| `20261220010000_identity_settings` | `users`, `settings`, RLS |
| `20261220020000_pairing` | Mã mời, ghép cặp |
| `20261220030000_tasks` | Nhãn, việc lặp, việc, việc con |
| `20261220040000_next_occurrence_after_today` | Quy tắc R4 |
| `20261220050000_labels_search` | Màu nhãn, tìm kiếm không dấu |

**Kiểm tra:** vào Supabase → **Table Editor**. Phải thấy các bảng `users`, `settings`, `pair_invites`, `labels`, `recurrences`, `tasks`, `subtasks`.

---

## 3. Đăng nhập bằng Google (OAuth)

### 3.1. Trên Google Cloud

1. Vào https://console.cloud.google.com, tạo project mới, đặt tên `Cup po`.
2. Vào **APIs & Services → OAuth consent screen**:
   - User type: **External**.
   - App name: `Cúp pồ`; điền support email và developer email.
   - Scopes: để mặc định (email, profile, openid).
   - **Publishing status**: lúc đầu là *Testing*. Ở chế độ này **chỉ những email bạn thêm vào mục Test users mới đăng nhập được**. Thêm email của 2 bạn vào đó, hoặc bấm **Publish app** để ai cũng đăng nhập được.
3. Vào **Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorised redirect URIs**: `https://<PROJECT_ID>.supabase.co/auth/v1/callback`
4. Bấm Create, rồi copy **Client ID** và **Client secret**.

### 3.2. Trên Supabase

1. Vào **Authentication → Sign In / Providers → Google**.
2. Bật **Enable**, dán **Client ID** và **Client secret**, bấm Save.

> **Phần URL Configuration làm ở bước 6**, vì cần có địa chỉ Vercel trước.

---

## 4. Tạo các khóa bí mật (trên máy bạn)

Khóa VAPID, dùng cho thông báo đẩy:

```bash
npx web-push generate-vapid-keys
```

Lệnh in ra **Public Key** và **Private Key**. Tạo **một lần duy nhất** rồi giữ nguyên mãi mãi, vì đổi khóa thì mọi thiết bị phải bật lại thông báo.

Chuỗi bí mật cho job mỗi phút (`JOB_SECRET`):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Lưu cả 3 giá trị vào trình quản lý mật khẩu.

---

## 5. Lấy API key của Supabase

Vào Supabase → **Project Settings → API Keys**:

| Key | Dùng cho biến | Công khai được không |
|---|---|---|
| **Publishable key** (`sb_publishable_…`) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Được (nằm trong trình duyệt, RLS bảo vệ dữ liệu) |
| **Secret key** (`sb_secret_…`) | `SUPABASE_SERVICE_ROLE_KEY` | **Không bao giờ**. Key này bỏ qua RLS |

> Nếu trang chỉ có tab *Legacy API keys*, dùng `anon` thay cho Publishable và `service_role` thay cho Secret. Cả hai kiểu key đều chạy được.

---

## 6. Deploy lên Vercel

1. Vào https://vercel.com → **Add New → Project** → import repo `Couple_TaskManager_App`.
2. **Root Directory**: bấm Edit và chọn `04_Implement/web`. **Bắt buộc**, nếu không build sẽ lỗi.
3. Framework: Next.js (Vercel tự nhận ra).
4. **Environment Variables**: thêm đủ 7 biến:

| Biến | Giá trị |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<PROJECT_ID>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (bước 5) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key (bước 5) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public Key (bước 4) |
| `VAPID_PRIVATE_KEY` | Private Key (bước 4) |
| `VAPID_SUBJECT` | `mailto:<email của bạn>` |
| `JOB_SECRET` | Chuỗi hex 64 ký tự (bước 4) |

Chỉ trong phase 0, thêm biến thứ 8 nếu muốn chạy trang thử nghiệm `/spike`:

| Biến | Giá trị |
|---|---|
| `SPIKE_ACCESS_CODE` | Mã bất kỳ, ít nhất 8 ký tự |

5. **Nhánh deploy:** Vercel mặc định deploy nhánh `main`. Nếu code chưa được merge vào `main`, vào **Settings → Git → Production Branch** và đặt `claude/hopeful-bell-uac71p`.
6. Bấm **Deploy**. Xong thì ghi lại địa chỉ, ví dụ `https://cuppo.vercel.app`. Từ đây trở đi gọi là `<APP_URL>`.

---

## 7. Hoàn tất trong Supabase

### 7.1. URL đăng nhập

Vào **Authentication → URL Configuration**:

- **Site URL**: `<APP_URL>`
- **Redirect URLs**: bấm *Add URL* cho từng địa chỉ:
  - `<APP_URL>/auth/callback`
  - `http://localhost:3000/auth/callback` (để chạy trên máy)

### 7.2. Bật job mỗi phút

Vào **SQL Editor → New query**, dán đoạn sau (thay `<APP_URL>` và `<JOB_SECRET>`) rồi bấm **Run**:

```sql
select vault.create_secret('<APP_URL>/api/jobs/dispatch', 'dispatch_url');
select vault.create_secret('<JOB_SECRET>', 'job_secret');
```

`<JOB_SECRET>` phải **trùng từng ký tự** với biến `JOB_SECRET` trên Vercel.

> **Xóa query này khỏi SQL Editor sau khi chạy**, vì nó chứa khóa bí mật.

---

## 8. Kiểm tra

### 8.1. Đăng nhập

1. Mở `<APP_URL>`. Trang tự chuyển sang `/login`.
2. Bấm **Đăng nhập bằng Google**, chọn tài khoản. Đăng nhập xong, app vào màn **Hôm nay**.
3. Vào Supabase → **Table Editor → users**. Phải có một dòng với email của bạn.

### 8.2. Job mỗi phút

Đợi 2–3 phút rồi chạy trong SQL Editor:

```sql
select jobname, schedule, active from cron.job;
```

Kết quả phải có `dispatch-every-minute | * * * * * | true`.

```sql
select status_code, created
from net._http_response
order by created desc
limit 5;
```

| Kết quả | Ý nghĩa |
|---|---|
| `200` | Chạy đúng |
| `401` | `job_secret` trong Vault khác `JOB_SECRET` trên Vercel. Xem mục 9 |
| `404` | `dispatch_url` sai địa chỉ |
| Không có dòng nào | Vault chưa có đủ 2 secret, hoặc job chưa chạy |

### 8.3. Ghép cặp

Mỗi người đăng nhập bằng tài khoản Google của mình. Một người vào **Cài đặt → Người ấy** để lấy mã mời, người kia nhập mã đó.

---

## 9. Lỗi thường gặp

| Triệu chứng | Cách sửa |
|---|---|
| `db push` báo không kết nối được | Kiểm tra lại database password. Nếu quên: **Project Settings → Database → Reset database password**, rồi chạy lại `link` |
| Google báo `redirect_uri_mismatch` | Redirect URI trên Google phải đúng là `https://<PROJECT_ID>.supabase.co/auth/v1/callback`, không phải địa chỉ Vercel |
| Google báo app chưa được xác minh / không cho đăng nhập | Consent screen đang ở *Testing*: thêm email vào **Test users**, hoặc bấm **Publish app** |
| Đăng nhập xong lại quay về `localhost` | **Site URL** ở bước 7.1 còn để địa chỉ mặc định |
| Đăng nhập xong bị đưa về `/login?error=1` | Thiếu `<APP_URL>/auth/callback` trong **Redirect URLs** |
| Vercel build lỗi "Missing environment" | Thiếu biến ở bước 6. Thêm vào rồi **Redeploy** |
| Job trả về `401` | Sửa secret cho khớp: chạy query bên dưới bảng này |
| App không vào được sau vài ngày | Project Free tự **tạm dừng sau 7 ngày** không hoạt động. Vào dashboard bấm **Restore project** |

Query sửa secret khi job trả về `401`:

```sql
select vault.update_secret(
  (select id from vault.secrets where name = 'job_secret'),
  '<JOB_SECRET đúng>'
);
```

---

## 10. (Tùy chọn) Chạy trên máy với database thật

Tạo file `04_Implement/web/.env.local` với **đúng 7 biến** như bước 6. Sau đó chạy:

```bash
npm run dev
```

Mở `http://localhost:3000`. File `.env.local` đã nằm trong `.gitignore`, **không commit file này**.

Muốn chạy hoàn toàn offline bằng Supabase local (cần Docker), xem `README.md`, mục *Run locally*.

---

## 11. Sau khi cài xong: các bài thử phase 0

Xem chi tiết trong `README.md`, mục *Phase 0 spikes*:

- **S1**: thông báo đẩy trên iPhone (phải *Thêm vào Màn hình chính* trước).
- **S2**: sau 24 giờ, job chạy đủ khoảng 1 440 lần.
- **S3**: bỏ không 8 ngày để xem project Free có bị tạm dừng không.

Kết quả S1 và S2 quyết định cách làm mốc M6 (nhắc việc, offline).
