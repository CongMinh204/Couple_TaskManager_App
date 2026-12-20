"use client";

import { useEffect, useState } from "react";
import { base64UrlToUint8Array } from "@/lib/base64url";
import type { HeartbeatSummary } from "@/lib/heartbeats";

type Env = { standalone: boolean; ios: boolean; pushSupported: boolean; permission: string };

const card = "rounded-[10px] border border-hairline bg-surface p-3";
const button =
  "h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-on-ink transition-transform duration-[120ms] active:scale-[0.97] disabled:opacity-40";
const input = "h-10 w-full rounded-lg border border-hairline bg-paper px-3 text-sm outline-none focus:border-ink";

export function SpikePanel({ vapidPublicKey }: { vapidPublicKey: string }) {
  const [env, setEnv] = useState<Env | null>(null);
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [subscriptionId, setSubscriptionId] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [status, setStatus] = useState<HeartbeatSummary | null>(null);

  const say = (line: string) =>
    setLog((l) => [`${new Date().toLocaleTimeString("vi-VN")} ${line}`, ...l].slice(0, 20));

  useEffect(() => {
    // Read browser-only state after hydration (navigator/window are not available on the server).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnv({
      standalone:
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
      ios: /iPad|iPhone|iPod/.test(navigator.userAgent),
      pushSupported: "serviceWorker" in navigator && "PushManager" in window,
      permission: "Notification" in window ? Notification.permission : "unsupported",
    });
    setCode(localStorage.getItem("spike-code") ?? "");
    setLabel(localStorage.getItem("spike-label") ?? "");
    const id = Number(localStorage.getItem("spike-sub-id"));
    if (id > 0) setSubscriptionId(id);
  }, []);

  async function subscribe() {
    try {
      localStorage.setItem("spike-code", code);
      localStorage.setItem("spike-label", label);
      const permission = await Notification.requestPermission();
      setEnv((e) => (e ? { ...e, permission } : e));
      if (permission !== "granted") return say(`Quyền thông báo: ${permission}`);
      const registration = await navigator.serviceWorker.ready;
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(vapidPublicKey),
        }));
      const res = await fetch("/api/spike/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, label, subscription: sub.toJSON() }),
      });
      const json = await res.json();
      if (!res.ok) return say(`Đăng ký lỗi: ${json.error}`);
      localStorage.setItem("spike-sub-id", String(json.id));
      setSubscriptionId(json.id);
      say(`Đã đăng ký thiết bị #${json.id}`);
    } catch (e) {
      say(`Lỗi: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  async function schedule(delayMinutes: number) {
    const res = await fetch("/api/spike/schedule", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, subscriptionId, delayMinutes }),
    });
    const json = await res.json();
    if (!res.ok) return say(`Hẹn lỗi: ${json.error}`);
    say(`Sẽ gửi sau ${delayMinutes} phút (lúc ${new Date(json.dueAt).toLocaleTimeString("vi-VN")}). Đóng app và khóa máy để thử.`);
  }

  async function loadStatus() {
    const res = await fetch(`/api/spike/status?code=${encodeURIComponent(code)}`);
    const json = await res.json();
    if (!res.ok) return say(`Không đọc được nhịp: ${json.error}`);
    setStatus(json);
  }

  if (!env) return null;

  return (
    <div className="mt-5 flex flex-col gap-3.5">
      <section className={card}>
        <h2 className="text-[13px] font-semibold uppercase tracking-[.06em] text-ink-muted">Thiết bị này</h2>
        <ul className="mt-2 text-sm">
          <li>Đã cài như app: {env.standalone ? "có" : "chưa"}</li>
          <li>iPhone/iPad: {env.ios ? "có" : "không"}</li>
          <li>Hỗ trợ thông báo đẩy: {env.pushSupported ? "có" : "không"}</li>
          <li>Quyền thông báo: {env.permission}</li>
        </ul>
        {env.ios && !env.standalone && (
          <p className="mt-2 text-[13px] text-danger">
            Trên iPhone, bấm Chia sẻ rồi “Thêm vào MH chính”, mở app từ màn hình chính rồi mới bật thông báo.
          </p>
        )}
      </section>

      <section className={`${card} flex flex-col gap-2`}>
        <input className={input} placeholder="Mã truy cập thử nghiệm" value={code} onChange={(e) => setCode(e.target.value)} />
        <input className={input} placeholder="Tên thiết bị (vd. iPhone aiden)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className={button} disabled={!env.pushSupported || !code || !label || !vapidPublicKey} onClick={subscribe}>
          Bật thông báo trên thiết bị này
        </button>
        {!vapidPublicKey && <p className="text-[13px] text-danger">Thiếu NEXT_PUBLIC_VAPID_PUBLIC_KEY.</p>}
      </section>

      <section className={`${card} flex flex-col gap-2`}>
        <p className="text-sm">Hẹn một thông báo thử, rồi đóng app và khóa màn hình:</p>
        <div className="flex gap-2">
          {[1, 2, 5].map((m) => (
            <button key={m} className={button} disabled={!subscriptionId} onClick={() => schedule(m)}>
              {m} phút
            </button>
          ))}
        </div>
      </section>

      <section className={`${card} flex flex-col gap-2`}>
        <button className={button} disabled={!code} onClick={loadStatus}>
          Xem nhịp tác vụ mỗi phút
        </button>
        {status && (
          <ul className="text-sm">
            <li>Trong 24 giờ: {status.last24h} lần (mục tiêu ≈ 1 440)</li>
            <li>Tổng 7 ngày: {status.total}</li>
            <li>Lần cuối: {status.last ? new Date(status.last).toLocaleString("vi-VN") : "chưa có"}</li>
            <li>Khoảng trống &gt; 3 phút: {status.gaps.length}</li>
            {status.gaps.slice(-5).map((g) => (
              <li key={g.from} className="text-[13px] text-ink-muted">
                {new Date(g.from).toLocaleString("vi-VN")} → {g.minutes} phút
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="text-[13px] text-ink-muted">
        {log.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </section>
    </div>
  );
}
