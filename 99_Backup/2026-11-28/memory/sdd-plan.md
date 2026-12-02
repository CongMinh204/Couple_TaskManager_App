---
name: sdd-plan
description: Plan tài liệu SDD (Report 4) đã soạn 2026-11-27, chờ aiden duyệt; vị trí file và các điểm cần quyết
metadata:
  type: project
  modified: 2026-11-27T08:01:48.702Z
---

2026-11-27: plan SDD (bản 2, bám Report 4 nhóm G25 = uploads/hearth/a8e3eb05...) ở /mnt/project-files/plans/SDD-plan.md, chờ aiden duyệt (chưa viết tài liệu).
Khung theo mẫu Report 4 (High Level Design: architecture, package, component, deployment, database; Detailed Design: patterns + class/sequence mỗi tính năng; Class Specifications; Other: state-chart, thuật toán, tích hợp, bảo mật, offline) + mượn từ Report 7 (Technology vs Software architecture, lý do + trade-off, Overall class diagram).
Mẫu: Report 4 template = uploads/hearth/3e7224ca..., Report 7 (SBSS tổng hợp, text) = uploads/hearth/dc8d4f8f..., SRS CupPo có 38 UC, SC-01..15.
Thư mục trên máy tên là 03_SDS (không phải 03_SDD).
7 điểm chờ quyết: Next.js+TS; dữ liệu đi qua API (View→Controller→Service→Entity) + RLS; pg_cron gọi /api/jobs/dispatch; Class Spec chỉ Controller/Service/Entity; PlantUML; file 03_SDS/CupPo_Report4_SDD.docx; ~22 sequence diagram.
Bản 2 thêm 4 điểm chờ quyết: bỏ component/deployment diagram; class diagram mỗi luồng; shadcn/ui; không tách Repository (Persistence = SupabaseDb).
Liên quan: [[diagrams]]
2026-11-27 aiden duyệt: trong SDD ghi phiên bản theo số chính (Next.js 16 (React 19), TypeScript 7, Tailwind 4, TanStack Query 5, Serwist 9, Zod 4, supabase-js 2); số chi tiết khóa trong package.json khi code.
2026-11-28: aiden "ok tiến hành" = duyệt toàn bộ plan bản 2 (11 điểm, mỗi luồng 1 class + 1 sequence, ~63 hình). Bắt đầu viết CupPo_Report4_SDD.docx.

## Build status (2026-11-28)
- Draft v1 done: /mnt/project-files/03_SDS/CupPo_Report4_SDD.docx (+ .pdf), 141 pages, 69 figures, 93 tables, 25 flows covering 38 UCs. Diagram sources (.puml/.png) in 03_SDS/diagrams, generator scripts in 03_SDS/source (render.sh regenerates everything; needs plantuml.jar). Waiting on aiden's review; Copied to D:\SelfTaught\Code\Couple_TaskManager_App\03_SDS (docx, pdf, diagrams.zip with .puml/.png + generator source) on 2026-11-28.
