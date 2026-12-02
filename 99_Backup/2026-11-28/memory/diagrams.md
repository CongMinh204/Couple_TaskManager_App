---
name: diagrams
description: Context diagram và 12 sequence diagram (Mermaid) đã viết, nằm trong project files
metadata:
  type: project
  modified: 2026-11-23T15:50:58.994Z
---

2026-11-23: đã viết /mnt/project-files/context-diagram.md (ngữ cảnh mức 0 + cấu trúc bên trong) và /mnt/project-files/sequence-diagram.md (12 luồng: đăng nhập, thêm/sửa, việc lặp, xóa+Hoàn tác, xem chéo riêng tư, Web Push, Pomodoro, thói quen, thống kê/so sánh, tìm không dấu, xuất file, offline). Chờ aiden duyệt.

Giả định kỹ thuật đã ghi trong sơ đồ (chưa được aiden xác nhận): cron Vercel mỗi phút gửi nhắc và báo hết giờ Pomodoro; Hoàn tác khoảng 5 giây rồi mới xóa trên server; xuất CSV nén zip theo bảng; lọc riêng tư ở RLS.
