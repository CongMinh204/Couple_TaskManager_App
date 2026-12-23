import type { InputHTMLAttributes, ReactNode } from "react";

/** A field of a popup with its name over it. */
export function TextField({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-muted">
      {label}
      <input
        autoComplete="off"
        className="h-[46px] w-full rounded-[10px] border border-outline bg-surface px-[13px] text-[15px] font-normal text-ink outline-none focus:border-ink"
        {...props}
      />
    </label>
  );
}

export function ErrorLine({ children }: { children: ReactNode }) {
  return (
    children && (
      <p role="alert" className="mt-3 text-[13px] font-medium text-danger">
        {children}
      </p>
    )
  );
}
