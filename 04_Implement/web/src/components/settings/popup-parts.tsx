import type { InputHTMLAttributes, ReactNode } from "react";

/** A field of a popup with its name over it. */
export function TextField({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm text-ink-muted">
      {label}
      <input
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-outline bg-surface px-3 text-base font-normal text-ink outline-none focus:border-ink"
        {...props}
      />
    </label>
  );
}

export function ErrorLine({ children }: { children: ReactNode }) {
  return (
    children && (
      <p role="alert" className="mt-3 text-sm font-medium text-danger">
        {children}
      </p>
    )
  );
}
