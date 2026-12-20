import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập · Cúp pồ" };

/** SC-01 Login (UC-01). */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="relative flex min-h-dvh flex-1 overflow-hidden">
      <div aria-hidden className="absolute top-[70px] -left-[90px] size-[280px] rounded-full bg-[color-mix(in_srgb,var(--accent-2)_35%,var(--paper))]" />
      <div aria-hidden className="absolute top-[330px] -right-[80px] size-[220px] rounded-full bg-[color-mix(in_srgb,var(--accent)_45%,var(--paper))] opacity-70" />
      <div className="relative mx-auto flex w-full max-w-[420px] flex-col px-7 pb-12">
        <div className="flex flex-1 flex-col items-center justify-center gap-[18px] text-center">
          <Logo />
          <h1 className="text-[40px] leading-none font-bold tracking-[-0.035em]">Cúp pồ</h1>
          <p className="max-w-[30ch] text-ink-muted">Việc của hai đứa, gọn trong một chỗ.</p>
        </div>
        <LoginForm initialError={error !== undefined} />
      </div>
    </main>
  );
}

function Logo() {
  return (
    <svg width="80" height="56" viewBox="0 0 40 28" role="img" aria-label="Logo Cúp pồ">
      <defs>
        <clipPath id="logo-left">
          <circle cx="14" cy="14" r="11" />
        </clipPath>
      </defs>
      <circle cx="14" cy="14" r="11" fill="var(--accent-2)" />
      <circle cx="26" cy="14" r="11" fill="var(--accent)" />
      <circle cx="26" cy="14" r="11" fill="var(--ink)" clipPath="url(#logo-left)" />
    </svg>
  );
}
