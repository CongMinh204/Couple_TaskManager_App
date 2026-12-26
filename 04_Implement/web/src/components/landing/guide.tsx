"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SnowCap } from "@/components/noel/ornaments";
import { Icon, type IconName } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import type { Texts } from "@/i18n/vi";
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

interface Step {
  words: ReactNode;
  /** The same on other phones. */
  or?: string;
  keys: ReactNode;
}

/** What to do on each kind of phone, and in another app, to get out of it into the browser. */
function stepsOf({ landing: { guide } }: Texts) {
  const dots = <b role="img" aria-label={guide.dots}>⋯</b>;
  const dotsUpright = <b role="img" aria-label={guide.dotsUpright}>⋮</b>;
  const { iphone, android, outside } = guide;
  return {
    iphone: [
      { words: iphone.share(dots), or: iphone.shareOr, keys: <><Key icon="dots" size={20} /><Key icon="share" size={20} /></> },
      { words: iphone.add, keys: <Key icon="addToHome" /> },
      // An iPhone keeps what is signed in there apart from Safari.
      { words: iphone.confirm, keys: <Key word={iphone.confirmKey} /> },
    ],
    android: [
      { words: android.menu(dotsUpright), keys: <Key icon="dotsUpright" size={20} /> },
      { words: android.add, or: android.addOr, keys: <Key icon="addToHome" /> },
      { words: android.confirm, keys: <Key word={android.confirmKey} /> },
    ],
    outside: (browser: string): Step[] => [
      { words: outside.menu(dots, dotsUpright), keys: <><Key icon="dots" size={20} /><Key icon="dotsUpright" size={20} /></> },
      { words: outside.open, or: outside.openOr(browser), keys: <Key icon="compass" /> },
    ],
  };
}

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

const button =
  "relative flex items-center justify-center rounded-xl bg-ink font-semibold whitespace-nowrap text-paper transition-transform duration-[120ms] ease-(--ease) active:scale-[0.98]";

/** What Chrome gives a page that can be installed. It can be shown once. */
interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Chrome lets the page itself ask, once someone has been here for a while: then one button is enough. */
function Android() {
  const t = useTexts();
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
    <Frame title={t.landing.guide.title} words={t.landing.guide.words}>
      {offer ? (
        <button type="button" onClick={install} className={`${button} h-12 gap-2 px-5`}>
          <SnowCap />
          <Icon name="download" size={18} strokeWidth={2} />
          {t.landing.guide.install}
        </button>
      ) : (
        <Steps steps={stepsOf(t).android} />
      )}
    </Frame>
  );
}

function CopyAddress({ browser }: { browser: string }) {
  const texts = useTexts().landing.guide.outside;
  const [result, setResult] = useState<"copied" | "failed">();
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(undefined), 2000);
    return () => clearTimeout(timer);
  }, [result]);
  return (
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1 text-[14px] leading-[1.4]">
        {result === "failed"
          ? texts.copyFailed(<span className="break-all select-all">{window.location.origin}</span>)
          : texts.copyHint(browser)}
      </span>
      <button
        type="button"
        onClick={async () => setResult((await copyText(window.location.origin)) ? "copied" : "failed")}
        className={`${button} h-11 flex-none gap-[7px] px-3.5 text-[14px]`}
      >
        <Icon name={result === "copied" ? "check" : "copy"} size={17} />
        {texts.copy}
      </button>
      <span role="status" className="sr-only">
        {result === "copied" && texts.copied}
      </span>
    </div>
  );
}

/**
 * On a phone: how Cúp pồ gets on the home screen, where it opens as an app. `inside` another app it says how to get out
 * first, because Google lets nobody sign in there.
 */
export function Guide({ phone, inside }: Visitor) {
  const t = useTexts();
  if (inside) {
    const browser = phone === "iphone" ? "Safari" : "Chrome";
    return (
      <Frame title={t.landing.guide.outside.title(browser)} words={t.landing.guide.outside.words}>
        <Steps steps={stepsOf(t).outside(browser)} />
        <div className="h-px bg-hairline" />
        <CopyAddress browser={browser} />
      </Frame>
    );
  }
  if (phone === "android") return <Android />;
  if (phone === "iphone")
    return (
      <Frame title={t.landing.guide.title} words={t.landing.guide.words}>
        <Steps steps={stepsOf(t).iphone} />
      </Frame>
    );
  return null;
}
