"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SnowCap } from "@/components/noel/ornaments";
import { Icon, type IconName } from "@/components/ui/icons";
import { copyText } from "@/lib/clipboard";
import type { Visitor } from "@/lib/visitor";

/** A button of the phone, drawn as it looks there. */
function Key({ icon, size = 21, word }: { icon?: IconName; size?: number; word?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-[38px] flex-none place-items-center rounded-[11px] border border-outline bg-paper text-[14px] font-semibold ${word ? "px-3" : "w-[38px]"}`}
    >
      {word ?? <Icon name={icon!} size={size} />}
    </span>
  );
}
const dots = <b role="img" aria-label="ba chấm ngang">⋯</b>;
const dotsUpright = <b role="img" aria-label="ba chấm dọc">⋮</b>;

interface Step {
  words: ReactNode;
  /** The same on other phones. */
  or?: string;
  keys: ReactNode;
}

const IPHONE: Step[] = [
  {
    words: <>Bấm {dots} rồi chọn <b>Chia&nbsp;sẻ</b></>,
    or: "Máy cũ: bấm thẳng Chia\u00a0sẻ",
    keys: <><Key icon="dots" size={20} /><Key icon="share" size={20} /></>,
  },
  { words: <>Kéo xuống, chọn <b>Thêm vào Màn&nbsp;hình&nbsp;chính</b></>, keys: <Key icon="addToHome" /> },
  // An iPhone keeps what is signed in there apart from Safari.
  { words: <>Bấm <b>Thêm</b>, mở biểu tượng mới rồi đăng&nbsp;nhập</>, keys: <Key word="Thêm" /> },
];
const ANDROID: Step[] = [
  { words: <>Bấm {dotsUpright} ở góc trên bên phải</>, keys: <Key icon="dotsUpright" size={20} /> },
  { words: <>Chọn <b>Cài đặt và tạo lối tắt</b></>, or: "Hoặc: Thêm vào màn\u00a0hình\u00a0chính", keys: <Key icon="addToHome" /> },
  { words: <>Bấm <b>Cài đặt</b></>, keys: <Key word="Cài đặt" /> },
];
const outside = (browser: string): Step[] => [
  { words: <>Bấm {dots} hoặc {dotsUpright} ở góc màn&nbsp;hình</>, keys: <><Key icon="dots" size={20} /><Key icon="dotsUpright" size={20} /></> },
  { words: <>Chọn <b>mở bằng trình duyệt</b></>, or: `Hoặc: Mở trong ${browser}`, keys: <Key icon="compass" /> },
];

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-col gap-[11px]">
      {steps.map(({ words, or, keys }, i) => (
        <li key={i} className="flex min-h-10 items-center gap-2.5">
          <span aria-hidden="true" className="grid size-[26px] flex-none place-items-center rounded-full bg-ink text-[13px] leading-none font-bold text-paper">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1 leading-[1.4]">
            {words}
            {or && <span className="mt-px block text-[13px] text-ink-muted">{or}</span>}
          </span>
          <span className="flex flex-none gap-1.5">{keys}</span>
        </li>
      ))}
    </ol>
  );
}

function Frame({ title, words, children }: { title: string; words: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="relative flex flex-col gap-3.5 rounded-[18px] border border-hairline bg-surface p-4 text-left text-[15px]">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- the icon that the phone will show, already small */}
        <img src="/icons/icon-192.png" alt="" width={48} height={48} className="flex-none rounded-[11px] shadow-[0_0_0_1px_var(--hairline)]" />
        <span className="min-w-0 flex-1">
          <b className="block text-[16px] leading-[1.3] tracking-[-0.01em]">{title}</b>
          <span className="mt-0.5 block text-[13px] leading-[1.4] text-ink-muted">{words}</span>
        </span>
      </div>
      {children}
    </section>
  );
}
const ADD = { title: "Thêm vào màn hình chính", words: "Mở như một app, không phải gõ\u00a0địa\u00a0chỉ." };

const button =
  "relative flex items-center justify-center rounded-xl bg-ink font-semibold whitespace-nowrap text-paper transition-transform duration-[120ms] ease-(--ease) active:scale-[0.98]";

/** What Chrome gives a page that can be installed. It can be shown once. */
interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Chrome lets the page itself ask, once someone has been here for a while: then one button is enough. */
function Android() {
  const [offer, setOffer] = useState<InstallPrompt>();
  const [isInstalled, setInstalled] = useState(false);
  useEffect(() => {
    const onOffer = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallPrompt);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onOffer);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onOffer);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (isInstalled) return null;
  const install = async () => {
    setOffer(undefined);
    const { outcome } = await offer!.prompt();
    if (outcome === "accepted") setInstalled(true);
  };
  return (
    <Frame {...ADD}>
      {offer ? (
        <button type="button" onClick={install} className={`${button} h-12 gap-2 px-5`}>
          <SnowCap />
          <Icon name="download" size={18} strokeWidth={2} />
          Cài đặt Cúp pồ
        </button>
      ) : (
        <Steps steps={ANDROID} />
      )}
    </Frame>
  );
}

function CopyAddress({ browser }: { browser: string }) {
  const [result, setResult] = useState<"copied" | "failed">();
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(undefined), 2000);
    return () => clearTimeout(timer);
  }, [result]);
  return (
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1 text-[14px] leading-[1.4]">
        {result === "failed" ? (
          <>
            Chưa chép được. Giữ vào địa chỉ để chép: <span className="break-all select-all">{window.location.origin}</span>
          </>
        ) : (
          `Không thấy nút đó? Chép địa chỉ rồi dán vào ${browser}.`
        )}
      </span>
      <button
        type="button"
        onClick={async () => setResult((await copyText(window.location.origin)) ? "copied" : "failed")}
        className={`${button} h-11 flex-none gap-[7px] px-3.5 text-[14px]`}
      >
        <Icon name={result === "copied" ? "check" : "copy"} size={17} />
        Sao chép
      </button>
      <span role="status" className="sr-only">
        {result === "copied" && "Đã chép địa chỉ."}
      </span>
    </div>
  );
}

/**
 * On a phone: how Cúp pồ gets on the home screen, where it opens as an app. `inside` another app it says how to get out
 * first, because Google lets nobody sign in there.
 */
export function Guide({ phone, inside }: Visitor) {
  if (inside) {
    const browser = phone === "iphone" ? "Safari" : "Chrome";
    return (
      <Frame title={`Mở bằng ${browser} để đăng nhập`} words="Google không cho đăng nhập ngay trong Zalo hay Messenger.">
        <Steps steps={outside(browser)} />
        <div className="h-px bg-hairline" />
        <CopyAddress browser={browser} />
      </Frame>
    );
  }
  if (phone === "android") return <Android />;
  if (phone === "iphone")
    return (
      <Frame {...ADD}>
        <Steps steps={IPHONE} />
      </Frame>
    );
  return null;
}
