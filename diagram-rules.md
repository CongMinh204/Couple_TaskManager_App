# Quy tắc vẽ diagram – Cúp pồ (Couple_TaskManager_App)

Rút từ hình mẫu trong Report 3 (SRS) và Report 4 (SDD) mà aiden gửi (ngày 26/11/2026, tài khoản cũ). aiden duyệt lưu ngày 02/12/2026.
Mọi thread vẽ hoặc sửa sơ đồ phải theo file này. Muốn đổi quy tắc thì lên plan gửi aiden duyệt trước.

## 0. Chung
- Chữ trên sơ đồ viết bằng tiếng Anh (theo quy ước tài liệu).
- Vẽ bằng công cụ vẽ hình (draw.io), xuất ảnh rồi chèn vào .docx như mẫu. Không dùng Mermaid trong tài liệu nộp.
- Lưu file .drawio trong thư mục `diagrams` của tài liệu tương ứng (02_SRS/diagrams, 03_SDD/...).

## 1. Context diagram (SRS 1.1, mẫu Cafeteria Ordering System)
- Chỉ có 1 hình tròn ở giữa là cả hệ thống, bên trong không vẽ gì (không tab, không DB, không cron).
- Xung quanh là các ô chữ nhật, mỗi ô là một thực thể bên ngoài: người dùng, hệ thống ngoài, thiết bị. Thứ nằm trong hệ thống (DB, host, hàng đợi) không vẽ thành thực thể ngoài.
- Mỗi mũi tên là một luồng dữ liệu, nhãn là danh từ (ví dụ "meal order", "menu"). Luồng hai chiều vẽ hai mũi tên riêng, mỗi cái một nhãn.
- Chỉ có hình tròn, ô chữ nhật, mũi tên và nhãn. Không icon, không màu, không phần "nhìn gần hơn".

## 2. Swim-lane diagram (SRS 1.2 Main Workflows)
Thay quy tắc cũ ngày 04/12/2026 theo tài liệu "Quy tắc vẽ Swimlane Diagram (E-Care)" aiden gửi (https://claude.ai/artifact/LmsXw145qrkz4x4WHM2mNd). Dạng UML Activity Diagram có làn.
- Khung: thanh tiêu đề trên cùng nền xanh nhạt, chữ đậm, tên `<Tên quy trình> Flow`, không trùng giữa các sơ đồ.
- Làn dọc (cột), mỗi làn một tác nhân, tiêu đề làn nền trắng chữ đậm, nền làn trắng, ngăn bằng đường kẻ đen. Tác nhân người ở bên trái, làn System ngoài cùng bên phải. 2–3 làn mỗi sơ đồ; nhiều hơn thì tách Sub-flow.
- Luồng chạy từ trên xuống; chuyển giao giữa tác nhân đi ngang qua ranh giới làn. Mỗi hình nằm gọn trong một làn.
- Chỉ dùng 7 ký hiệu: Initial Node (chấm đen, đúng 1), Action (chữ nhật bo góc nền xanh nhạt #dae8fc viền #6c8ebf), Decision (hình thoi nền hồng nhạt #f8cecc viền #b85450), Activity Final Node (vòng tròn có chấm đen), Control Flow (mũi tên đen nét liền, đầu đặc), Guard (Yes/No trên mũi tên rời Decision), Document. Sub-flow là Action có hậu tố `(Sub-flow)`, tên trùng tiêu đề trang được gọi.
- Nhãn tiếng Anh, Title Case. Action: `<số>. <Động từ> <Đối tượng>`; Decision: `<số>. <Điều kiện>?` (dính dấu ?). Action và Decision chung một dãy số theo luồng chính, bắt đầu từ 1. Start/End không đánh số, không chữ.
- Mũi tên gấp góc vuông, gắn vào hình, không xuyên qua hình khác. Nhánh Yes đi tiếp luồng chính (xuống), nhánh No rẽ sang bên hoặc quay lại. Vòng lặp phải có điều kiện dừng. Tách nhiều End chỉ khi các nhánh kết thúc khác nhau. Không có hình mồ côi.
- Chỉ dùng màu để phân loại ký hiệu, không tô màu theo tác nhân. Một font, cùng cỡ chữ; Action trong một làn căn thẳng hàng.
- Mỗi quy trình một trang. Tên tác nhân thống nhất trên mọi sơ đồ (Owner, Viewer, Google OAuth, Web Push Service, System).
- Checklist trước khi nộp: xem mục 8 của tài liệu gốc.

## 3. Use case diagram (SRS 1.3.2, mẫu Guest/Student)
- Mỗi sơ đồ chỉ cho một tác nhân hoặc một luồng nghiệp vụ.
- Tác nhân là hình người que nằm ngoài khung; use case là hình oval nằm trong khung chữ nhật của hệ thống.
- Tên use case là động từ + đối tượng, ngắn (Login System, View Blog List).
- Tác nhân nối use case bằng đường liền, không mũi tên.
- Quan hệ giữa use case chỉ dùng extend: mũi tên nét đứt có nhãn «extend», đi từ use case mở rộng tới use case gốc.
- Quan hệ kế thừa giữa tác nhân dùng mũi tên đầu tam giác rỗng (Student kế thừa Guest).

## 4. Screen flow (SRS 1.4.1)
- Chỉ có ô chữ nhật là màn hình và mũi tên là chuyển màn hình. Không nhãn, không icon, không màu.
- Có một màn hình vào, từ đó đi tới màn đăng nhập và các màn công khai.
- Màn trung tâm toả ra các màn quản lý; mỗi màn danh sách nối sang màn chi tiết, thêm mới hoặc sửa.
- Một hình duy nhất cho cả hệ thống. Các màn con thuộc cùng một màn thì gom trong một khung.
- Kèm bảng Screen Authorization (vai trò nào vào được màn nào).

## 5. ERD (SRS 1.5)
- Ký hiệu Crow-Foot: mỗi bảng là một khung, tên thực thể ở trên, thuộc tính xếp dưới, mỗi dòng một thuộc tính.
- Khoá chính ghi đầu tiên và gạch chân; có đánh dấu khoá ngoại.
- Đường nối giữa các bảng có nhãn là động từ ngắn (having, booking, including).
- Hai đầu đường nối ghi bội số bằng chân quạ: một (gạch), nhiều (chân quạ), tùy chọn (vòng tròn). Tránh đường nối dài vòng quanh.
- Kèm bảng mô tả thực thể bên dưới hình.

## 6. Sequence diagram (SDD, Detailed Design)
- Một sơ đồ cho một tính năng, đặt cùng class diagram của tính năng đó.
- 5 lớp, từ trái sang phải: Actor (hình người que) → View «boundary» → Controller «control» → Service «service» → Entity «entity». (Đã duyệt trong plan SDD ngày 28/11.)
- Tên cột ghi kiểu lớp bên dưới; tiêu đề cột lặp lại ở cuối sơ đồ.
- Mỗi cột có đường đời nét đứt và hộp hoạt động hẹp khi đang xử lý.
- Mũi tên đặc là lời gọi hàm, ghi tên hàm và tham số, ví dụ processRegistration(studentId, courseId). Mũi tên nét đứt là giá trị trả về, ví dụ return "Paid".
- Luồng đi từ trên xuống: Actor gọi View, View gọi Controller, Controller gọi Service, Service gọi Entity, rồi trả ngược lại và View hiển thị kết quả.
- Không dùng câu văn làm nhãn mũi tên.

## 7. Các sơ đồ SDD khác (theo mục lục mẫu Report 4)
- Cần có: sơ đồ kiến trúc, package, component, deployment, class (tổng và theo tính năng), state-chart nếu cần.
- Chưa có quy tắc vẽ chi tiết rút từ mẫu; khi vẽ thì rút quy tắc từ hình mẫu Report 4 và gửi aiden duyệt rồi bổ sung vào file này.
