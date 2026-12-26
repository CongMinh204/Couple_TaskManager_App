"use client";

import { lazy, Suspense, type ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { EdgeStrip, TopEdge } from "@/components/ui/top-edge";
import type { Problem } from "./scene";

/** The night alone, before its picture is there. */
const Sky = () => <div className="scene absolute inset-0" />;
/** Every screen brings this page with it, but the picture is only fetched for a problem. Without it the words are enough. */
const Scene = lazy(() =>
  import("./scene").then(
    (made) => ({ default: made.Scene }),
    () => ({ default: Sky }),
  ),
);

/** Computers have the room for a line of its own. */
const NewLine = () => (
  <>
    {" "}
    <br className="max-[880px]:hidden" />
  </>
);

const WORDS: Record<Problem, { title: ReactNode; more: ReactNode }> = {
  screen: {
    title: (
      <>
        Xin lỗi,
        <NewLine />
        màn này bị lỗi
      </>
    ),
    more: (
      <>
        Lỗi đã được báo về để sửa.
        <NewLine />
        Việc bạn đã lưu vẫn còn nguyên.
      </>
    ),
  },
  data: {
    title: "Chưa lấy được dữ liệu",
    more: (
      <>
        Máy chủ đang trục trặc, không phải do máy của bạn.
        <NewLine />
        Những gì đã lưu không mất.
      </>
    ),
  },
  address: { title: "Không có trang này", more: "Có thể địa chỉ bị gõ nhầm hoặc trang đã đổi chỗ." },
};

/** Where the words are. Under them is room for what stands there, so that a low window scrolls. */
const SIDE = "min-[880px]:ml-[clamp(24px,4vw,64px)] min-[880px]:w-[min(47%,620px)]";
const PLACES: Record<Problem | "inApp", string> = {
  inApp:
    "pt-[104px] pb-[386px] min-[880px]:ml-[clamp(40px,5vw,84px)] min-[880px]:w-[min(46%,500px)] min-[880px]:pt-[150px] min-[880px]:pb-[370px] min-[1120px]:pb-[230px]",
  screen: `pt-[132px] pb-[370px] min-[880px]:pt-[190px] min-[880px]:pb-[260px] ${SIDE}`,
  data: `pt-[132px] pb-[370px] min-[880px]:pt-[190px] min-[880px]:pb-[260px] ${SIDE}`,
  address: `pt-[132px] pb-[408px] min-[880px]:pt-[180px] min-[880px]:pb-[300px] ${SIDE}`,
};

const BUTTON =
  "flex h-[50px] items-center justify-center rounded-[14px] border px-6 text-[15px] font-semibold whitespace-nowrap transition-transform duration-[120ms] ease-(--ease) active:scale-[0.98] disabled:opacity-60 max-[880px]:flex-1";
const FIRST = "border-transparent bg-ink text-paper";
const SECOND = "border-[color-mix(in_srgb,var(--ink)_30%,transparent)]";

/**
 * Instead of a screen that broke, of all screens while the server gives no data, or of a page that does not exist.
 * `inApp`: the sidebar or the tabs are still there. `again`: another try, which is `waiting` for its end.
 */
export function ProblemPage({
  problem,
  inApp = false,
  snow = true,
  again,
  waiting = false,
}: {
  problem: Problem;
  inApp?: boolean;
  snow?: boolean;
  again?: () => void;
  waiting?: boolean;
}) {
  const { title, more } = WORDS[problem];
  return (
    <main className={inApp ? "fixed inset-0 overflow-y-auto min-[880px]:left-[220px]" : "relative flex-1"}>
      {inApp ? <EdgeStrip over="night" /> : <TopEdge night />}
      <div className={`relative overflow-hidden ${inApp ? "min-h-full" : "min-h-dvh"}`}>
        <Suspense fallback={<Sky />}>
          <Scene problem={problem} inApp={inApp} snow={snow} />
        </Suspense>
        <div className="night relative">
          {!inApp && (
            <div className="absolute top-[22px] left-5 flex items-center gap-2.5 min-[880px]:top-[30px] min-[880px]:left-[clamp(24px,4vw,64px)] min-[880px]:gap-3 max-[880px]:*:first:h-[25px] max-[880px]:*:first:w-9">
              <Logo width={44} />
              <span className="text-[18px] font-bold tracking-[-0.02em] min-[880px]:text-[20px]">Cúp pồ</span>
            </div>
          )}
          <div className={`max-[880px]:px-5 ${PLACES[inApp ? "inApp" : problem]}`}>
            <div role="alert">
              <h1 className="text-[32px] leading-[1.16] font-bold tracking-[-0.03em] text-balance min-[880px]:text-[clamp(42px,3.7vw,56px)] min-[880px]:leading-[1.14]">
                {title}
              </h1>
              <p className="mt-2.5 mb-5 text-[16px] leading-[1.55] text-pretty min-[880px]:mt-4 min-[880px]:mb-7 min-[880px]:text-[18px]">{more}</p>
            </div>
            <div className="flex max-w-[400px] gap-2.5">
              {again && (
                <button type="button" onClick={again} disabled={waiting} className={`${BUTTON} ${FIRST}`}>
                  Thử lại
                </button>
              )}
              {problem !== "data" && (
                // Loads the app from its start: nothing of what went wrong is left.
                <a href="/" className={`${BUTTON} ${again ? SECOND : FIRST}`}>
                  Về trang chính
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
