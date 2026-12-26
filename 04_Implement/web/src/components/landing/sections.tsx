"use client";

import { useId, useState, type ReactNode } from "react";
import { Flame } from "@/components/habits/flame";
import { Ball, Pair } from "@/components/noel/balls";
import type { Knit } from "@/components/noel/knitting";
import { AtHome, AtNight, BANDS, Drifts, Drips, NightLights, SmallHome, Sweater, type Light } from "@/components/noel/landscape";
import { Globe } from "@/components/noel/snow-globe";
import { Snowfall } from "@/components/noel/snowfall";
import { acrossWords, downWords, snowfall } from "@/components/noel/weather";
import { TimeRing } from "@/components/timer/rings";
import { useMediaQuery } from "@/hooks/use-media-query";
import { usePalette } from "@/hooks/use-palette";
import type { Dim, Weather } from "@/lib/snow";
import { PartnerNow, SampleHabit, SampleWeek, SESSION, TwoDevices } from "./samples";

/* What Cúp pồ does, one part after the other. Each is one page for phones and computers, besides the drawings in it. */

const phone = "min-[880px]:hidden";
const computer = "max-[880px]:hidden";
const h2 = "text-[31px] leading-[1.16] font-bold tracking-[-0.03em] text-balance min-[880px]:text-[clamp(38px,3.5cqw,54px)] min-[880px]:leading-[1.14]";
const p = "text-[16px] leading-[1.55] text-pretty min-[880px]:text-[18px]";
/** On phones a column in the middle, on computers as wide as the page goes. */
const wrap = "relative mx-auto max-w-[430px] px-(--side) min-[880px]:max-w-[1640px]";

const useIsPhone = () => !useMediaQuery("(min-width: 880px)");

// The page between the nights ---------------------------------------------------

/** Large crystals, so pale that the page stays clear; on the dark palette white snow. */
const pale = (density: number, crystalSize: Weather["crystalSize"]): Weather => ({ density, size: [1, 1], crystals: 1, crystalSize, speed: 0.8 });
const white = (density: number): Weather => ({ ...snowfall(density), crystals: 0.17, speed: 0.8 });

const DAY_SNOW = {
  light: { phone: pale(0.022, [6, 10]), computer: pale(0.0103, [7, 13]) },
  dark: { phone: white(0.087), computer: white(0.03) },
};
/** None behind the words, which are at the top, or at the left. */
const awayFromWords: Record<"phone" | "computer", Dim> = {
  phone: (_x, y) => Math.min(1, Math.max(0, (y - 330) / 40)),
  computer: acrossWords(0, [0.36, 0.3]),
};

function DaySnow({ words = false }: { words?: boolean }) {
  const light = usePalette() === "yule" ? "dark" : "light";
  const device = useIsPhone() ? "phone" : "computer";
  return <Snowfall weather={DAY_SNOW[light][device]} level={1} dim={words && light === "light" ? awayFromWords[device] : undefined} className="text-(color:--drift)" />;
}

// An and Linh ---------------------------------------------------------------------

/** Two circles behind the devices on phones, one lower than the other. */
function CirclesDown({ first, second, r, height, fills, className }: { first: number; second: number; r: number; height: number; fills: [string, string]; className: string }) {
  const lens = useId();
  const [top, low] = [
    { cx: first, cy: r, r },
    { cx: second, cy: height - r, r },
  ];
  return (
    <svg width={390} height={height} aria-hidden="true" className={`absolute left-1/2 -ml-[195px] overflow-visible ${phone} ${className}`}>
      <clipPath id={lens}>
        <circle {...top} />
      </clipPath>
      <circle {...top} fill={fills[0]} />
      <circle {...low} fill={fills[1]} />
      <circle {...low} fill="var(--ink)" clipPath={`url(#${lens})`} />
    </svg>
  );
}

export function TwoDays() {
  const [isPrivate, setPrivate] = useState(true);
  return (
    <section className="relative overflow-hidden pt-[52px] pb-[84px] min-[880px]:pt-6 min-[880px]:pb-32">
      <DaySnow words />
      <div className={`${wrap} grid items-center gap-10 min-[1001px]:grid-cols-[minmax(270px,0.74fr)_minmax(0,2fr)] min-[1001px]:gap-[clamp(76px,7cqw,130px)]`}>
        {/* Narrow computer windows have no room for them beside the two. */}
        <div className="flex flex-col gap-3 min-[880px]:gap-5 min-[880px]:max-[1001px]:grid min-[880px]:max-[1001px]:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)] min-[880px]:max-[1001px]:gap-x-12 min-[880px]:max-[1001px]:gap-y-3.5">
          <h2 className={`${h2} min-[880px]:max-[1001px]:row-span-2`}>Thấy ngày của nhau</h2>
          <p className={`${p} ${phone}`}>
            Cúp pồ là app quản lý công việc cho đúng hai người. Việc của An nằm ngay trên máy của Linh, xem được chứ không sửa được, giờ tự đổi
            theo từng máy.
          </p>
          <p className={`${p} ${computer}`}>
            Việc của An nằm ngay trên máy của Linh, xem được chứ không sửa được. Hai đứa ở hai múi giờ thì giờ tự đổi theo từng máy.
          </p>
          <p className={p}>
            Quà bất ngờ thì bật Riêng tư. Thử tắt đi rồi nhìn <span className={phone}>xuống</span>
            <span className={computer}>sang</span> máy của Linh.
          </p>
        </div>
        <div className="relative [--gap:36px] max-[880px]:min-h-[590px] min-[880px]:py-[34px]">
          <div aria-hidden="true" className={`absolute top-1/2 left-1/2 aspect-[186/100] w-[calc((100%+var(--gap))*1.08)] -translate-1/2 -scale-x-100 ${computer}`}>
            <Pair apart={0.86} bare />
          </div>
          <CirclesDown first={128} second={262} r={165} height={580} fills={["var(--accent)", "var(--accent-2)"]} className="top-[calc(50%-295px)]" />
          <TwoDevices
            isPrivate={isPrivate}
            onChange={setPrivate}
            className="relative flex flex-col gap-5 min-[880px]:grid min-[880px]:grid-cols-2 min-[880px]:items-start min-[880px]:gap-(--gap)"
          />
        </div>
      </div>
    </section>
  );
}

// A focus session -------------------------------------------------------------------

const FOCUS_STARS: Light[] = [[5, 150, 1.2], [4, 430, 1], [48, 112, 1.2], [51, 600, 1], [71, 84, 1], [88, 98, 1.4], [96.5, 560, 1], [97, 250, 1.1]];
const FOCUS_SNOW = { phone: snowfall(0.136), computer: snowfall(0.047) };
const besideGlobe = { phone: downWords(0.3, [0.44, 0.52]), computer: acrossWords(0.32, [0.46, 0.56]) };
const HEM: Knit = [
  { motif: "dots", color: "var(--cream)" },
  { motif: "hearts", color: "var(--accent-2)" },
  { motif: "zigzag", color: "var(--cream)" },
];
const BARS = [8, 14, 18, 11, 16, 9, 13];

/** The timer as in a session. Its words grow with it. */
function Timer() {
  const small = "text-[clamp(12px,4.6cqw,22px)] leading-[1.45] text-ink-muted";
  return (
    <div className="@container relative grid aspect-square w-[300px] place-items-center min-[880px]:w-[clamp(400px,38cqw,600px)]">
      {/* With a little more snow on the ground than a real one has by then. */}
      <Globe gone={0.44} level={1} className="inset-[5.4%]" />
      <TimeRing gone={1 - SESSION.part} />
      <div className="relative text-center">
        <div className={small}>Pomodoro</div>
        <div className="text-[20cqw] leading-none font-semibold tracking-[-0.03em]">{SESSION.left}</div>
        <div className={small}>Phiên 2/4</div>
        <div className="mt-[2.6cqw] flex flex-col items-center gap-0.5">
          <span aria-hidden="true" className="flex h-[6.6cqw] items-center gap-[1.1cqw]">
            {BARS.map((height, i) => (
              <i
                key={i}
                style={{ height: `${0.36 * height}cqw`, animationDuration: `${1.1 + 0.17 * (i % 4)}s`, animationDelay: `${-0.23 * i}s` }}
                className="block w-[1.1cqw] animate-[equalizer_1.1s_ease-in-out_infinite] rounded-full bg-current"
              />
            ))}
          </span>
          <span className="text-[clamp(12px,4.6cqw,20px)] font-semibold">First Snow</span>
        </div>
      </div>
    </div>
  );
}

export function Focus() {
  const device = useIsPhone() ? "phone" : "computer";
  return (
    <section className="relative overflow-hidden bg-(--sky) pt-[66px] pb-[84px] min-[880px]:pt-[118px] min-[880px]:pb-[158px]">
      <div aria-hidden="true" className="absolute inset-0 text-snow">
        <div className={computer}>
          <NightLights stars={FOCUS_STARS} />
        </div>
        <Snowfall weather={FOCUS_SNOW[device]} level={1} dim={besideGlobe[device]} />
        <Sweater unit={3} knit={HEM} className={`-bottom-[5px] ${phone}`} />
        <Sweater knit={HEM} className={`-bottom-[5px] ${computer}`} />
        <Drifts seed={0.4} className={`h-10 w-[max(100%,700px)] knit:hidden ${phone}`} />
        <Drifts seed={1} className={`h-[70px] w-[max(100%,1920px)] knit:hidden ${computer}`} />
        <Drips look={0} />
      </div>
      <div className={`night ${wrap} grid items-center gap-8 min-[880px]:grid-cols-[minmax(0,1fr)_minmax(0,0.86fr)] min-[880px]:gap-[clamp(48px,6cqw,110px)]`}>
        <div className="grid place-items-center">
          <Timer />
        </div>
        <div className="flex max-w-[520px] flex-col gap-3.5 min-[880px]:gap-5">
          <h2 className={h2}>Biết khi nào nên nhắn</h2>
          <p className={p}>Linh bấm giờ làm báo cáo, máy của bạn hiện đồng hồ đang đếm và việc Linh đang làm. Hết phiên rồi hẵng nhắn.</p>
          <div className="day my-1 flex flex-col gap-2.5 rounded-[18px] bg-paper p-3 min-[880px]:my-1.5 min-[880px]:gap-3 min-[880px]:p-3.5">
            <PartnerNow />
          </div>
          <p className={p}>Trong phiên có nhạc không lời, hết giờ có một tiếng chuông nhẹ.</p>
        </div>
      </div>
    </section>
  );
}

// Streaks and statistics ----------------------------------------------------------------

const FLAMES = [
  { days: 3, size: "h-[50px] min-[880px]:h-[58px]" },
  { days: 12, size: "h-[58px] min-[880px]:h-[68px]" },
  { days: 40, size: "h-[68px] min-[880px]:h-20" },
];

/** Words on one of the circles, with what they are about. */
function OnCircle({ title, words, className, children, picture }: { title: string; words: string; className: string; children: ReactNode; picture?: ReactNode }) {
  return (
    <div
      className={`absolute flex w-[min(318px,100cqw-32px)] -translate-y-1/2 flex-col gap-2.5 min-[880px]:inset-y-0 min-[880px]:w-[30.5%] min-[880px]:translate-y-0 min-[880px]:justify-center min-[880px]:gap-3.5 ${className}`}
    >
      {picture}
      <h2 className="text-[31px] leading-[1.16] font-bold tracking-[-0.03em] text-balance min-[880px]:text-[clamp(32px,2.9cqw,46px)] min-[880px]:leading-[1.14]">{title}</h2>
      <p className="mb-1.5 text-[16px] leading-[1.55] text-pretty min-[880px]:mb-2 min-[880px]:text-[17px] min-[880px]:leading-normal">{words}</p>
      <div className="text-ink">{children}</div>
    </div>
  );
}

/** On the logo, as large as the page. */
export function Both() {
  return (
    <section className="relative overflow-hidden max-[880px]:h-[1090px] min-[880px]:pt-10 min-[880px]:pb-[150px]">
      <div className={computer}>
        <DaySnow />
      </div>
      <CirclesDown first={150} second={240} r={280} height={990} fills={["var(--accent-2)", "var(--accent)"]} className="top-6" />
      <div className="relative mx-auto [--big-d:clamp(490px,53cqw,860px)] max-[880px]:h-full min-[880px]:h-(--big-d) min-[880px]:w-[calc(var(--big-d)*1.78)]">
        <div aria-hidden="true" className={`absolute inset-0 ${computer}`}>
          <Pair apart={0.78} bare />
        </div>
        <OnCircle
          title="Giữ lửa mỗi ngày"
          words="Mỗi thói quen có một ngọn lửa. Chuỗi ngày càng dài, lửa cháy càng mạnh."
          className="text-on-accent-2 max-[880px]:top-[274px] max-[880px]:left-[max(16px,50%-167px)] min-[880px]:left-[9.6%]"
          picture={
            <div
              role="img"
              aria-label="Ngọn lửa sau 3, 12 và 40 ngày"
              className="mb-1.5 flex items-end gap-[26px] text-[14px] font-semibold [--spark:var(--ink)] min-[880px]:mb-2 min-[880px]:gap-[clamp(26px,2.6cqw,44px)] min-[880px]:text-[15px] snowy:[--spark:var(--accent)]"
            >
              {FLAMES.map(({ days, size }) => (
                <span key={days} className="flex flex-col items-center gap-[7px] min-[880px]:gap-2">
                  <Flame streak={days} done className={size} />
                  {days} ngày
                </span>
              ))}
            </div>
          }
        >
          <SampleHabit />
        </OnCircle>
        <OnCircle
          title="Tuần này ai chăm hơn?"
          words="Bật So sánh là thấy số việc hai đứa làm xong mỗi ngày, cạnh nhau."
          className="text-on-accent max-[880px]:top-[784px] max-[880px]:left-[max(16px,50%-151px)] min-[880px]:left-[59.4%]"
        >
          <SampleWeek />
        </OnCircle>
      </div>
    </section>
  );
}

// How the two become a couple --------------------------------------------------------------

const END_STARS: Light[] = [[4, 100, 1.2], [3, 600, 1], [22, 150, 1.1], [33, 624, 1], [67, 600, 1.3], [78, 130, 1], [96.5, 612, 1.2]];
const END_SNOW = { phone: snowfall(0.15), computer: snowfall(0.057) };
const behindSteps = { phone: downWords(0.3, [0.04, 0.12], [0.72, 0.82]), computer: downWords(0.32, [0.04, 0.12], [0.66, 0.78]) };
const CODE = "K7M2QX";

/** From the wire over the steps to what hangs on it. */
const DROP = 58;

/** On a wire, one beside the other. Each is as high as a ball: 150 px. */
const HANGING: ReactNode[] = [
  <span key="you" className="relative grid size-[150px] place-items-center text-[21px] font-bold text-on-accent">
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
      <Ball fill="var(--accent)" string={DROP / 1.5} />
    </svg>
    <span className="relative">Bạn</span>
  </span>,
  // A board on two strings.
  <span key="code" className="relative block">
    <svg width={230} height={96} fill="var(--accent-2)" className="absolute bottom-[calc(100%-6px)] left-1/2 -ml-[115px] overflow-visible">
      <path d="M8 96V-4M222 96V-4" stroke="var(--accent-2)" strokeWidth={1.5} />
      <path d="M4 83h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zm214 0h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" stroke="var(--sky)" />
    </svg>
    <span className="flex gap-[7px] rounded-2xl bg-(--cream) px-4 py-3.5 text-[21px] leading-none font-bold text-(--sky)">
      {[...CODE].map((letter) => (
        <span
          key={letter}
          className="grid h-[49px] w-[42px] place-items-center rounded-[9px] border border-[color-mix(in_srgb,var(--sky)_24%,transparent)] bg-[color-mix(in_srgb,var(--sky)_3%,var(--cream))]"
        >
          {letter}
        </span>
      ))}
    </span>
  </span>,
  <span key="pair" className="relative block h-[150px] w-[258px] text-center text-[18px] leading-[1.2] font-bold">
    <Pair apart={0.72} heart={1.5} string={(DROP + 2) / 1.5} />
    <span className="absolute inset-y-0 left-[5%] grid w-[33%] place-items-center text-on-accent-2">Người ấy</span>
    <span className="absolute inset-y-0 right-[5%] grid w-[33%] place-items-center text-on-accent">Bạn</span>
  </span>,
];

/** The same on one string, one under the other: 108 px wide. */
const ON_STRING: ReactNode[] = [
  <SmallBall key="you" fill="var(--accent)" className="text-[18px] text-on-accent">
    Bạn
  </SmallBall>,
  <SmallBall key="code" fill="var(--cream)" className="text-[21px] text-(--sky)">
    {CODE.slice(0, 3)}
    <br />
    {CODE.slice(3)}
  </SmallBall>,
  <span key="pair" className="relative -mx-2.5 block h-[76px] w-32">
    <Pair apart={0.684} heart={2} />
  </span>,
];
function SmallBall({ fill, className, children }: { fill: string; className: string; children: ReactNode }) {
  return (
    <span className={`relative grid size-[108px] place-items-center text-center leading-[1.2] font-bold ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <Ball fill={fill} />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

const STEPS = [
  { title: "Đăng nhập bằng Google", words: "Lần đầu là có tài khoản luôn." },
  { title: "Gửi mã cho người ấy", words: "Mã có 6 ký tự, dùng được 24 giờ." },
  { title: "Người ấy nhập mã", words: "Thành một cặp, từ đó thấy ngày của nhau." },
];

/** `children`: the button, if there can be one. */
export function End({ children }: { children: ReactNode }) {
  const device = useIsPhone() ? "phone" : "computer";
  return (
    <section className="relative min-h-[900px] overflow-hidden min-[880px]:min-h-[1010px]">
      <AtNight snow={END_SNOW[device]} dim={behindSteps[device]}>
        <div className={phone}>
          <SmallHome />
          <Sweater unit={3} knit={BANDS.slice(0, 5)} />
        </div>
        <div className={computer}>
          <NightLights stars={END_STARS} moon={[89, 120, 26]} />
          <AtHome />
          <Sweater />
        </div>
        <Drips look={1} />
      </AtNight>
      <div className="night relative mx-auto max-w-[430px] px-(--side) pt-[70px] min-[880px]:max-w-none min-[880px]:px-0 min-[880px]:pt-28">
        <h2 className="text-[36px] leading-[1.16] font-bold tracking-[-0.03em] text-balance min-[880px]:text-center min-[880px]:text-[clamp(42px,4.2cqw,64px)] min-[880px]:leading-[1.14]">
          Hai người, một mã
        </h2>
        <ol className="relative mt-1.5 flex flex-col gap-12 pt-10 max-[880px]:h-[488px] max-[880px]:pl-5 min-[880px]:mt-11 min-[880px]:mb-[52px] min-[880px]:flex-row min-[880px]:gap-0 min-[880px]:pt-0">
          <svg aria-hidden="true" viewBox="-40 0 80 382" width={80} height={382} fill="none" stroke="var(--accent-2)" strokeWidth={1.5} strokeLinejoin="round" className={`absolute top-0 left-[34px] ${phone}`}>
            <path d="M0 0V338M-26 366L0 338L26 366" />
          </svg>
          {STEPS.map(({ title, words }, i) => (
            <li
              key={title}
              className="relative flex h-[108px] flex-none items-center gap-[22px] min-[880px]:h-auto min-[880px]:min-w-0 min-[880px]:flex-1 min-[880px]:flex-col min-[880px]:gap-6 min-[880px]:px-[clamp(12px,1.6cqw,28px)] min-[880px]:pt-20 min-[880px]:text-center"
            >
              <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className={`absolute top-0 left-0 h-10 w-full overflow-visible ${computer}`}>
                <path d="M0 2Q50 42 100 2" fill="none" stroke="color-mix(in srgb, var(--cream) 45%, var(--sky))" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              </svg>
              <span aria-hidden="true" className={`grid h-[150px] origin-top place-items-center max-[1001px]:scale-[0.84] ${computer}`}>
                {HANGING[i]}
              </span>
              <span aria-hidden="true" className={`flex-none ${phone}`}>
                {ON_STRING[i]}
              </span>
              <span className="-mr-2 flex flex-col gap-[3px] min-[880px]:mr-0 min-[880px]:gap-1">
                <b className="text-[17px] leading-[1.3] tracking-[-0.02em] min-[880px]:text-[21px] min-[880px]:tracking-[-0.01em]">{title}</b>
                <span className="text-[15px] leading-[1.45] text-balance min-[880px]:text-[17px] min-[880px]:leading-normal">{words}</span>
              </span>
            </li>
          ))}
        </ol>
        {children}
      </div>
    </section>
  );
}
