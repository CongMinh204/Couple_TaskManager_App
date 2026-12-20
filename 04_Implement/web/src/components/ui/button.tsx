import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-ink text-on-ink",
  secondary: "bg-track text-ink",
  danger: "border-[1.5px] border-danger bg-transparent text-danger",
} as const;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`flex h-[46px] w-full items-center justify-center gap-2 rounded-lg font-semibold transition-transform duration-[120ms] ease-[var(--ease)] active:scale-[0.98] disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
