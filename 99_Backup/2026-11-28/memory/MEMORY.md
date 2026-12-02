# Cúp pồ todolist app
Web app todo tiếng Việt cho 2 người (aiden + người yêu). Đã hỏi xong 27 câu làm rõ SRS (chưa code). Đã có context-diagram.md và sequence-diagram.md (aiden đã duyệt). Tài liệu 01_ProjectIntroduction (.docx) đã viết (bản tiếng Việt, cần viết lại bằng tiếng Anh), chờ aiden duyệt; tiếp theo 02_SRS rồi 03_SDD (định dạng .docx theo tài liệu mẫu Report1/3/4 aiden đưa). Lưu ý: nhãn option của card tối đa 40 byte; tiếng Việt có dấu tốn nhiều byte, viết ngắn và kiểm tra chữ không bị hỏng.

## Quy trình bắt buộc
- Mọi nội dung/quy tắc MỚI muốn thêm vào tài liệu (ngoài những gì đã chốt dưới đây) phải lên plan chi tiết gửi aiden xem; aiden duyệt rồi mới được thêm vào tài liệu. Thread viết tài liệu cũng phải theo quy tắc này.
- Toàn bộ tài liệu dự án (01, 02, 03...) phải viết bằng tiếng Anh (aiden yêu cầu 2026-11-25). Chat với aiden vẫn dùng tiếng Việt; giao diện app vẫn chỉ tiếng Việt.

## Nơi lưu tài liệu
- aiden yêu cầu: mọi tài liệu tạo trong project này lưu vào thư mục máy D:\SelfTaught\Code\Couple_TaskManager_App (dùng folder access của thread qua list_devices/start_thread device.folder).
- Cấu trúc thư mục: 01_ProjectIntroduction, 02_SRS, 03_SDD, 04_Implement, 05_Development, 06_Testing (đã tạo). Diagram và SRS nằm trong 02_SRS (diagram có thể để 03_SDD, chờ aiden chọn).

## SDD (2026-11-27)
- Plan nằm ở /mnt/project-files/plans/SDD-plan.md (bản 2, bám Report 4 của nhóm G25), gồm 11 điểm cần aiden quyết. aiden duyệt toàn bộ plan ("ok tiến hành", 2026-11-28); bản nháp SDD v1 đã xong ở /mnt/project-files/03_SDS/, chờ aiden review. Cách ghi phiên bản đã đồng ý: số bản chính (Next.js 16, React 19, TypeScript 7).

## Đã chốt
- Đăng nhập Google, chỉ cho phép 2 email.
- Người kia chỉ xem (không tick/sửa), xem được tất cả tab (Việc, Lịch, Hẹn giờ, Thống kê, Thói quen).
- Mỗi việc có nút đánh dấu riêng tư (ẩn với người kia).
- Không giao việc cho nhau.
- Nhãn: mỗi người một bộ.
- Nền tảng: responsive/PWA tốt cho cả điện thoại và máy tính; xem được khi offline (sửa cần mạng); Supabase + Vercel; có xuất file (JSON/CSV, CSV nén thành zip), chưa cần nhập.
- Nhắc giờ: Web Push cả khi đóng app (iPhone phải cài PWA); không nhắc người kia. Gửi bằng tác vụ chạy mỗi phút (có thể dùng pg_cron của Supabase vì Vercel free không chạy cron mỗi phút).
- Múi giờ: mỗi người một múi giờ cố định (aiden Asia/Saigon UTC+7, người kia Hàng Châu Asia/Shanghai UTC+8), chỉnh trong Cài đặt; việc của ai tính theo giờ của người đó, khi xem chéo đổi sang giờ người xem.
- Quy tắc việc: "đúng hạn" = hoàn thành trong ngày hạn; xóa việc lặp thì hỏi "Chỉ lần này/Cả chuỗi"; lặp có kết thúc tuỳ chọn (theo ngày hoặc số lần); lặp tháng ngày 31 rơi vào ngày cuối tháng; việc con chỉ là checklist (tên + tick), không tự đóng việc cha; việc quá hạn giữ ở nhóm Quá hạn (không tự dồn sang hôm nay); nhắc trước việc cả ngày tính từ giờ mặc định 9:00 (chỉnh trong Cài đặt); xóa hẳn + Hoàn tác khoảng 5 giây, không thùng rác.
- Hẹn giờ: tính theo mốc giờ, chạy tiếp khi tắt tab/khóa màn hình, báo hết giờ bằng push; phiên không gắn việc vẫn lưu lịch sử.
- Thói quen: vượt mục tiêu vẫn tính xong (ghi 10/8, không đổi chuỗi); lặp theo thứ thì ngày không áp dụng không làm đứt chuỗi; bổ sung ngày đã qua không giới hạn.
- Thống kê: "ngày liên tiếp" = ngày có hoàn thành ≥1 việc; xem riêng từng người, và có chế độ so sánh trực quan 2 người khi muốn.
- Giao diện: không có thiết kế sẵn, Claude tự đề xuất bố cục, và tự chọn bộ 5 màu nhấn đạt tương phản ở cả sáng/tối, aiden duyệt trước khi code. Chỉ tiếng Việt; tìm bỏ dấu áp dụng cho tiêu đề, ghi chú, nhãn và việc con.
- Thứ tự làm: giai đoạn 1 = khung, đăng nhập, Việc, Lịch, nhắc giờ; sau đó Hẹn giờ, Thói quen, Thống kê.
