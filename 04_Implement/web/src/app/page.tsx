import Link from "next/link";
import { PALETTES } from "@/constants/palettes";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-[18px] pt-12 pb-16">
      <h1 className="text-[30px] font-bold leading-tight tracking-tight">Cúp pồ</h1>
      <p className="mt-1 text-[13px] text-ink-muted">Đang xây dựng · giai đoạn 0</p>

      <section className="mt-5 rounded-[10px] border border-hairline bg-surface p-3">
        <h2 className="text-[12px] font-semibold uppercase tracking-[.06em] text-ink-muted">Bộ màu</h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {Object.entries(PALETTES).map(([key, palette]) => (
            <div key={key} className="flex flex-col gap-1.5 rounded-lg border border-hairline p-2 text-[13px]">
              <span className="flex gap-0.5">
                {palette.colors.map((c) => (
                  <i key={c} className="block size-2.5 rounded-full ring-1 ring-black/20 ring-inset" style={{ background: c }} />
                ))}
              </span>
              {palette.label}
            </div>
          ))}
        </div>
      </section>

      <Link href="/spike" className="mt-4 inline-flex h-10 items-center rounded-lg bg-ink px-4 text-sm font-semibold text-on-ink">
        Trang thử nghiệm
      </Link>
    </main>
  );
}
