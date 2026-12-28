import type { ReactNode } from "react";
import { Pair } from "@/components/noel/balls";
import { AtNight, BANDS, Drifts, NightLights, plainRows, SmallHome, Sweater, WayHome, type Light } from "@/components/noel/landscape";
import type { Knit } from "@/components/noel/knitting";
import { HatShape } from "@/components/noel/scenery";
import { acrossWords, downWords, snowfall } from "@/components/noel/weather";
import { Icon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { APP_NAME } from "@/constants/app";
import { useTexts } from "@/i18n/use-texts";
import { LanguageButton } from "./language-button";

/* What the page begins with: on computers, on phones, and from the icon on the home screen. */

/** The owner's own words to friends. `className` has their size and how the lines are filled. */
function Letter({ className }: { className: string }) {
  const { letter, enjoy } = useTexts().landing.hero;
  return (
    <p className={className}>
      <span className="block">{letter}</span>
      {enjoy}{" "}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="inline-block size-[1em] -translate-y-px fill-[#F86718]">
        <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.7 4.5c2 0 3.6 1.1 5.3 3 1.7-1.9 3.3-3 5.3-3 3.7 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z" />
      </svg>
    </p>
  );
}

// Computers --------------------------------------------------------------------

const HERO_STARS: Light[] = [
  [3.2, 122, 1.1], [15, 96, 1.4], [25, 128, 1], [33, 60, 1.2], [41, 92, 1], [47, 486, 1.3], [51, 520, 1], [57, 60, 1.2], [88, 40, 1], [96, 150, 1.3], [97, 420, 1],
];
const HERO_SNOW = snowfall(0.065);
const besideWords = acrossWords(0.42, [0.54, 0.34]);

type Todo = [title: string, state?: "done" | "private"];

/** Someone's day, written on their ball. Its sizes grow with the ball. */
function BallDay({ name, count, todos, hat, className }: { name: string; count: string; todos: Todo[]; hat: string; className: string }) {
  const t = useTexts();
  return (
    <div className={`absolute inset-y-0 flex flex-col justify-center text-(--on) ${className}`}>
      <div className="mb-[0.95em] flex items-center gap-[0.62em]">
        <span aria-hidden="true" className="relative grid size-[2.35em] flex-none place-items-center rounded-full bg-(--on) font-bold text-(--ball)">
          <span className="text-[1.05em] leading-none">{name[0]}</span>
          <svg viewBox="0 0 34 26" className="absolute -top-[46%] -left-[15%] w-[92%] -rotate-13 overflow-visible">
            <HatShape fill={hat} line="color-mix(in srgb, var(--base-ink) 34%, transparent)" />
          </svg>
        </span>
        <span className="flex flex-col">
          <b className="text-[1.28em] leading-[1.2] tracking-[-0.01em]">{name}</b>
          <span className="text-[0.93em]">{t.landing.samples.tasksToday(count)}</span>
        </span>
      </div>
      <ul className="flex flex-col gap-[0.66em] font-medium">
        {todos.map(([title, state]) => (
          <li key={title} className="flex items-center gap-[0.62em]">
            <span className={`grid size-[1.2em] flex-none place-items-center rounded-[0.28em] text-(--ball) ${state === "done" ? "bg-(--on)" : "border-[0.11em] border-(--on)"}`}>
              {state === "done" && <Icon name="check" strokeWidth={3.4} className="size-[0.86em]" />}
            </span>
            <span className={`whitespace-nowrap ${state === "done" ? "line-through" : ""}`}>{title}</span>
            {state === "private" && <Icon name="lock" strokeWidth={2} className="-ml-[0.25em] size-[1em] flex-none" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** `children`: the button. */
export function Hero({ children }: { children: ReactNode }) {
  const t = useTexts();
  const { hero, samples } = t.landing;
  return (
    <header className="relative hidden min-h-[780px] overflow-hidden min-[880px]:block">
      <AtNight snow={HERO_SNOW} dim={besideWords}>
        <NightLights stars={HERO_STARS} moon={[47.5, 118, 25]} />
        <WayHome />
        <Sweater knit={[...plainRows(2), ...BANDS]} />
        <Drifts seed={2.2} className="hidden h-16 w-[max(100%,1920px)] yule:block" />
      </AtNight>
      <div className="night relative mx-auto flex min-h-[780px] max-w-[1640px] items-center px-(--side) [--ball-d:clamp(250px,26.4cqw,420px)]">
        <div className="absolute top-[30px] left-(--side) flex items-center gap-3">
          <Logo width={44} />
          <span className="text-[20px] font-bold tracking-[-0.02em]">{APP_NAME}</span>
        </div>
        {/* Its arrow ends where the page ends. */}
        <LanguageButton side="right" className="absolute top-[27px] right-[calc(var(--side)-10px)] z-10" />
        {/* The knitted hill is high: there the words start under the logo and end over it. */}
        <div className="relative min-w-0 flex-1 pb-24 knit:self-end knit:pt-[92px] knit:pb-[250px]">
          <h1 className="text-[clamp(38px,5.6cqw_-_11px,78px)] leading-[1.12] font-bold tracking-[-0.035em]">
            {hero.title[0]}
            <br />
            {hero.title[1]}
          </h1>
          <Letter className="mt-[22px] mb-[30px] max-w-[29em] text-[18px] leading-[1.55] text-pretty" />
          {children}
        </div>
        <div className="relative mb-[clamp(150px,11.4cqw,196px)] ml-6 h-(--ball-d) w-[calc(var(--ball-d)*1.8)] flex-none origin-[50%_-420px] animate-[swing_3.6s_ease-in-out_infinite_alternate] text-[calc(var(--ball-d)*0.0432)] leading-[1.4]">
          <Pair apart={0.8} string={900} heart={0.95} />
          <BallDay
            name="Xiao Baoo"
            count="1/4"
            todos={[[samples.meeting, "done"], [samples.report], [samples.gym], [samples.reading]]}
            hat="var(--berry)"
            className="left-[7.2%] w-[37.5%] [--ball:var(--accent-2)] [--on:var(--on-accent-2)]"
          />
          <BallDay
            name="Minh"
            count="2/4"
            todos={[[samples.market, "done"], [samples.run, "done"], [samples.exam], [samples.gift, "private"]]}
            hat="var(--accent-2)"
            className="left-[57.2%] w-[38%] [--ball:var(--accent)] [--on:var(--on-accent)]"
          />
        </div>
      </div>
    </header>
  );
}

// Phones -----------------------------------------------------------------------

/** The same words as on computers. */
function Brand({ large = false }: { large?: boolean }) {
  const t = useTexts();
  const { title } = t.landing.hero;
  return (
    <div className="flex flex-col items-center text-center">
      <Logo width={large ? 148 : 106} label={t.landing.logo} />
      <p className={`leading-[1.2] font-bold tracking-[-0.02em] ${large ? "mt-3 text-[min(24px,6.6vw)]" : "mt-1.5 text-[20px]"}`}>{APP_NAME}</p>
      <h1 className={`leading-[1.12] font-bold tracking-[-0.035em] ${large ? "mt-2.5 text-[min(46px,12.8vw)]" : "mt-1 text-[36px]"}`}>
        {title[0]}
        <br />
        {title[1]}
      </h1>
    </div>
  );
}

const TOP_STARS: Light[] = [[8, 40, 1], [20, 84, 0.9], [30, 22, 0.8], [72, 30, 1], [93, 92, 0.9], [6, 126, 0.8]];
const TOP_SNOW = snowfall(0.41);
const behindLetter = downWords(0.35, [0.13, 0.22], [0.8, 0.87]);
const TOP_KNIT: Knit = [
  { motif: "hearts", color: "var(--accent-2)" },
  { motif: "dots", color: "var(--cream)", times: 2 },
];

/** The night over the guide and the button. It is as high as its words, with room for the hills under them. */
export function PhoneTop() {
  return (
    <header className="relative overflow-hidden">
      <AtNight snow={TOP_SNOW} dim={behindLetter}>
        <NightLights stars={TOP_STARS} moon={[85, 46, 13]} />
        <SmallHome />
        <Sweater unit={3} knit={TOP_KNIT} />
        <Drifts seed={2.2} className="hidden h-[26px] w-[max(100%,791px)] yule:block" />
      </AtNight>
      <div className="night relative pt-5 pb-[88px]">
        <Brand />
        <Letter className="mx-auto mt-3 max-w-[430px] px-(--side) text-center text-[15px] leading-[1.45] text-balance" />
      </div>
    </header>
  );
}

const OPENED_STARS: Light[] = [
  [8, 60, 1], [20, 196, 1], [30, 32, 0.8], [72, 80, 1.1], [93, 232, 0.9], [7, 326, 1], [94, 366, 1], [16, 592, 0.9], [72, 606, 1],
];
const OPENED_SNOW = snowfall(0.25);
const behindAll = downWords(0.35, [0.26, 0.34], [0.72, 0.8]);

/** From the icon on the home screen: only what is needed to sign in. `children`: the button. */
export function Opened({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <AtNight snow={OPENED_SNOW} dim={behindAll}>
        <NightLights stars={OPENED_STARS} moon={[84, 128, 17]} />
        <SmallHome />
        <Sweater unit={3.2} knit={[...plainRows(8), ...BANDS]} />
      </AtNight>
      {/* A quarter down the whole screen, of which the part with the clock is not in the page. Higher on a short one, which would scroll. */}
      <div className="night relative mx-auto flex max-w-[430px] flex-col gap-[34px] px-6 pt-[calc(25.8dvh-(44px-var(--clock))*0.74)] pb-40 [@media(max-height:720px)]:pt-[13dvh]">
        <Brand large />
        {children}
      </div>
      {/* The strings come out of the dark: over them the phone has its clock, on the same colour. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(var(--zenith),transparent)]" />
    </div>
  );
}
