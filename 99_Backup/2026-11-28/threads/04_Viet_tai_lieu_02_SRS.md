# Thread 04: Viết tài liệu 02 SRS

- Bắt đầu: 2026-11-25 03:03 (giờ VN)
- Hoạt động cuối: 2026-11-25 04:21 (giờ VN)
- Trạng thái: done
- Số tin: 12
- Thread id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3CFhAC6VcMRqL5XvcezjVve

---

### aiden · 2026-11-25 03:03 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3CFhAC6VcMRqL5XvcezjVve</sub>

ok tiếp tục

📎 Đính kèm: CupPo_Report3_SRS.docx

---

### Claude · 2026-11-25 03:03 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3ByCXzCn6nzjD6FAwiyQQKy</sub>

*[Sự kiện hệ thống: remote_control_session]* Claude started working in a folder on your device that is already approved for this project.

---

### Claude · 2026-11-25 03:03 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ387GvtZzBF9HRjyrfX6KQ7E</sub>

**[Handed the machine session instructions]**

```
Viết tài liệu SRS bằng TIẾNG ANH, định dạng .docx, lưu vào D:\SelfTaught\Code\Couple_TaskManager_App\02_SRS (tên file CupPo_Report3_SRS.docx). Theo mẫu Report3 (SRS template, aiden đã đưa; file mẫu có thể đã nằm trong thư mục dự án, nếu không thì dùng khung dưới đây) và đồng bộ phong cách với 01_ProjectIntroduction\CupPo_Report1_ProjectIntroduction.docx (đọc để thống nhất tên, FE-n, LI-n, bìa, header). Khung đã được aiden duyệt: bìa + Record of Changes; 1 Overall Requirements (1.1 Context Diagram dùng lại context-diagram.md; 1.2 Main Workflows, mỗi luồng lớn một sơ đồ, bỏ swim-lane phức tạp; 1.3 User Requirements: actors = Owner (mỗi người với dữ liệu của mình), Viewer (người kia, chỉ xem), cùng actor hệ thống (reminder scheduler, Google, Web Push); bảng Use Case ~35 UC gom theo feature: Account, Tasks, Labels, Calendar, Reminders, Timer, Habits, Statistics, Settings, Export; UC diagram theo actor; 1.4 System Functionalities: screen flow, screen authorization, non-UI functions; 1.5 ERD với các entity User, Task, Subtask, Recurrence, Label, Reminder, TimerSession, Habit, HabitLog, PushSubscription, Settings); 2 Use Case Specifications (bảng 7 hàng cho mọi UC); 3 Functional Requirements theo màn hình (Login, Tasks, Task detail/edit, Calendar, Timer, Habits, Statistics gồm xem riêng và so sánh, Settings, Export; mỗi màn có mockup mô tả, ánh xạ UC, bảng Field); 4 Non-Functional (external interfaces, PWA/responsive, offline chỉ xem, hiệu năng, bảo mật 2 email/riêng tư, múi giờ, tiếng Việt và tìm bỏ dấu); 5 Appendix: BR-xx rút từ các quyết định đã chốt, MSG-xx, other. Nội dung phải bám đúng các quyết định đã chốt trong project memory (read_memory): Google login 2 email, Viewer chỉ xem tất cả tab, việc riêng tư ẩn hoàn toàn, nhãn mỗi người một bộ, múi giờ mỗi người, quy tắc việc/lặp/hẹn giờ/thói quen/thống kê, giao diện UI tiếng Việt. Các điểm mới aiden chưa chốt riêng (trạng thái việc chỉ Todo/Done, ưu tiên 3 bậc Cao/Vừa/Thấp, mã MSG do bạn đặt tên, Viewer không thấy cả chỗ trống của việc riêng tư) aiden vừa nói "ok tiếp tục" nên coi là đã duyệt, nhưng liệt kê rõ trong báo cáo. Bất kỳ nội dung hay quy tắc nào khác ngoài đã chốt thì KHÔNG tự thêm: lập danh sách để hỏi aiden. Làm xong cả tài liệu rồi báo ngắn gọn; nếu quá dài thì xong chương 1-2 trước và báo để duyệt.
```

---

### Claude · 2026-11-25 03:03 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3PzedmzDpGxanAvksKPyz4e</sub>

*[Sự kiện hệ thống: thread_session]* A member's own session joined this thread.

---

### Claude · 2026-11-25 03:04 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ32drtvccU8ftVhDsLUsxtxK</sub>

*[Sự kiện hệ thống: thread_session]* A member's own session is running on their device.

---

### Claude · 2026-11-25 03:04 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3PpqkDYQkD8uT1qAupjPZnY</sub>

**[Checklist tiến độ]**

```
Writing the SRS (Report 3)

✱ Read template, Report 1 and project decisions
○ Draft chapters 1–2 (overall requirements, use case specs)
○ Draft chapters 3–5 (screens, non-functional, appendix)
○ Build CupPo_Report3_SRS.docx and check it
```

---

### Claude · 2026-11-25 03:07 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3DPCk2GS2Xm5FidvtwkimEZ</sub>

**[Checklist tiến độ]**

```
Writing the SRS (Report 3)

✓ Read template, Report 1 and project decisions
✱ Draw diagrams (context, workflows, use cases, screen flow, ERD) and screen mockups
○ Write chapters 1–2 (overall requirements, use case specs)
○ Write chapters 3–5 (screens, non-functional, appendix)
○ Build CupPo_Report3_SRS.docx and check it in Word
```

---

### Claude · 2026-11-25 03:13 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3MJxxyh4oh7K8LmHFmGgTx1</sub>

**[Checklist tiến độ]**

```
Writing the SRS (Report 3)

✓ Read template, Report 1 and project decisions
✱ Draw diagrams (context, workflows, use cases, screen flow, ERD: done) and screen mockups (in progress)
○ Write chapters 1–2 (overall requirements, use case specs)
○ Write chapters 3–5 (screens, non-functional, appendix)
○ Build CupPo_Report3_SRS.docx and check it in Word
```

---

### Claude · 2026-11-25 03:16 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ37MhJ2EXNrsD2Sghp53at77</sub>

**[Checklist tiến độ]**

```
Writing the SRS (Report 3)

✓ Read template, Report 1 and project decisions
✓ Draw diagrams (context, workflows, use cases, screen flow, ERD) and 15 screen mockups
✓ Write use case specifications for all 38 use cases
✱ Write chapters 1, 3, 4, 5 text (overall requirements, screens, non-functional, rules and messages)
○ Build CupPo_Report3_SRS.docx and check it in Word
```

---

### Claude · 2026-11-25 03:21 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3Fe7ztPgapxVaeBuViymjq3</sub>

**[Checklist tiến độ]**

```
Writing the SRS (Report 3)

✓ Read template, Report 1 and project decisions
✓ Draw diagrams (context, workflows, use cases, screen flow, ERD) and 15 screen mockups
✓ Write use case specifications for all 38 use cases
✓ Write chapters 1, 3, 4, 5 (overall requirements, screens, non-functional, rules and messages)
✓ Build CupPo_Report3_SRS.docx and check it in Word (66 pages)
```

---

### Claude · 2026-11-25 03:21 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3UvQ35ZLuPFCBwoWxcJdhEc</sub>

The SRS is finished: 66 pages in English, saved as 02_SRS\CupPo_Report3_SRS.docx. It follows the Report3 template and uses the same cover and header style as Report 1.

**What's in it**
- **Chapter 1:** context diagram, 4 workflow diagrams, actors, 38 use cases with 6 use case diagrams, screen flow, screen permissions, background functions and the ERD (11 entities).
- **Chapter 2:** a full specification table for every use case.
- **Chapter 3:** 15 screens, each with a numbered wireframe and a field table.
- **Chapters 4 and 5:** non-functional requirements, 38 business rules (BR-01 to BR-38) and 21 system messages.

**Your 4 new approvals:** these are listed in section 5.3.1. Task status is only Todo or Done. Priority has 3 levels: Cao, Vừa, Thấp. I named the message codes and wrote their text. The partner sees no trace of a private task.

**16 open questions:** I didn't add any rule we haven't agreed. Wherever something is undecided, the document says "open issue" and points to section 5.3.2. The main ones:
1. What happens to tasks when their label is deleted?
2. Which reminder lead times can be chosen, and which one is the default?
3. What is the default priority, and what are the maximum text lengths?
4. Can the Viewer search the partner's tasks? How should a timer session linked to a private task appear to the partner?
5. Is a timer stopped early saved? Are stopwatch runs saved?
6. What goes in the 3 summary tiles of Focus History?
7. How is the habit "% done" calculated, and is a habit reminder skipped on days it doesn't apply?
8. How should the Month and Year charts group their bars?
9. What replaces swipe-to-delete on a computer?
10. Do we set performance targets?

The SRS also uses the "Của tôi / Của người ấy" switch from Report 1, which you haven't approved or dropped yet.

---

### Claude · 2026-11-25 04:21 (giờ VN)
<sub>id: cmsg_01Nq2prD7qRNE1ERg2AchSJ3PCAbissTsM8CPrkCFuAHkf</sub>

*[Sự kiện hệ thống: thread_session]* A member's own session went offline; messages wait for it.

---
