# Thread 05: Kiểm tra lại SRS đã cập nhật

- Bắt đầu: 2026-11-26 18:51 (giờ VN)
- Hoạt động cuối: 2026-11-26 18:52 (giờ VN)
- Trạng thái: đã resolved
- Số tin: 6
- Thread id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3JpWXhd9oeMyd4KCuw1oMfk

---

### aiden · 2026-11-26 18:51 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3JpWXhd9oeMyd4KCuw1oMfk</sub>

cập nhật lại đi doc đã cập nhật rồi

---

### Claude · 2026-11-26 18:51 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ34Bm8phKD9yU1WtK4C5CDVJ</sub>

*[Sự kiện hệ thống: thread_device]* Working in D:\SelfTaught\Code\Couple_TaskManager_App

---

### Claude · 2026-11-26 18:51 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3NZhpyXA8mpDj33H5UjbCN1</sub>

**[Checklist tiến độ]**

```
Kiểm tra hình trong SRS mới

✱ Tìm bản SRS mới nhất trong thư mục máy
○ Trích và xem từng hình
○ So với mẫu và báo lại
```

---

### Claude · 2026-11-26 18:52 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3FTmygsbfFedWpVodoCkutY</sub>

**[Checklist tiến độ]**

```
Kiểm tra hình trong SRS mới

✓ Tìm bản SRS mới nhất trong thư mục máy
✓ Trích và xem từng hình (18 hình sơ đồ)
✓ So với mẫu và báo lại
```

---

### Claude · 2026-11-26 18:52 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3G7e7Z94eFYNBtUPH8YvJvR</sub>

Mình đã kiểm tra bản `02_SRS/CupPo_Report3_SRS.docx`, sửa lúc 15:42 hôm nay (giờ VN). Chỉ có một bản SRS trong thư mục. Mình chỉ đọc, không sửa gì. Phần lớn hình đã đúng mẫu, còn 3 chỗ đáng sửa: **ERD sai chiều quan hệ Subtask–Task**, **các bước swim-lane đang là ô chữ nhật**, và **screen flow hơi rối**.

**Đã đúng mẫu**
- **Fig 1, Context:** một hình tròn ở giữa, thực thể ngoài là ô chữ nhật, mũi tên đều có nhãn danh từ, không có Vercel hay Supabase. Lệch nhỏ: bên trái ghi "aiden" còn bên phải ghi "Partner", nên đặt tên theo vai trò cho đồng bộ (ví dụ Owner / Partner). Tên app "Cúp pồ" có dấu tiếng Việt, nhưng đó là tên riêng nên mình nghĩ giữ được.
- **Fig 8–14 và 16, Use case:** mỗi hình một tác nhân, người que nằm ngoài khung, oval nằm trong khung, đường nối liền không mũi tên, mũi tên extend nét đứt có nhãn <<extend>> và đi đúng chiều. Tên use case đều là động từ + đối tượng.

**Còn lệch**
- **Fig 2–7, Swim-lane:** làn ngang, thoi và nhãn Yes/No đều đúng. Nhưng các bước đang vẽ bằng ô chữ nhật, mẫu thì dùng bầu dục; hiện chỉ Start/End là bầu dục.
- **Fig 6, Swim-lane nhắc giờ:** đường từ "Deliver push" vòng lên mép trên rồi mới xuống "Subscription expired?", nhìn rối. Mũi tên "Mark reminder as sent" xuống "Tap the notification" đi xuyên qua làn Web Push, đọc dễ hiểu nhầm thứ tự các bước.
- **Fig 2:** chữ "Email allowed?" chạm sát cạnh hình thoi.
- **Fig 15, Use case Viewer:** có thêm tác nhân Owner nối với Viewer bằng mũi tên kế thừa, nên một hình có hai tác nhân. Mẫu chỉ có một tác nhân cho mỗi hình.
- **Fig 17, Screen flow:** đúng phần hình khối (chỉ ô chữ nhật, mũi tên không nhãn, Login → Tasks rồi toả ra). Nhưng hai đường dài từ Tasks vòng qua đỉnh hình sang Task Details và Add/Edit Task, cộng thêm đường Task Details → Timer, làm hình rối. Mũi tên Calendar → Timer cũng khó hiểu. Timer và Statistics có ô con lồng bên trong, mẫu không có kiểu này.
- **Fig 18, ERD:** khoá chính có gạch chân, các đường nối đều có nhãn động từ. **Lỗi chính:** quan hệ "containing" đang vẽ ngược. Subtask giữ `task_id` (FK) nên Subtask phải là phía nhiều, Task là phía một, mà hình đang vẽ ngược lại. Ngoài ra có hai quan hệ cùng tên "having" (Task–Reminder và Habit–Reminder), nên đặt tên khác nhau cho dễ phân biệt.

Không hình nào có chữ tiếng Việt, trừ tên app ở Fig 1.

---

### Claude · 2026-11-26 18:52 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3XfRRNCHLLt8KFFufdbtU6e</sub>

*[Sự kiện hệ thống: activity]* Resolved this thread

---
