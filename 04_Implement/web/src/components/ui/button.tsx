import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-ink text-on-ink",
  secondary: "bg-track text-ink",
  danger: "border-danger bg-transparent text-danger",
  /** Does what cannot be undone. */
  red: "bg-danger text-on-danger",
} as const;

const SMALL = "flex-none gap-[7px] px-3.5 text-[14px] whitespace-nowrap";
const SIZES = {
  full: "h-[46px] w-full gap-2",
  /** In a row of Settings. */
  row: `h-9 ${SMALL}`,
  popup: `h-11 ${SMALL}`,
} as const;

export function Button({
  variant = "primary",
  size = "full",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES }) {
  // The line goes around the usual height.
  const outline = variant !== "danger" ? "" : size === "full" ? "border-[1.5px]" : "box-content border";
  return (
    <button
      type="button"
      className={`flex items-center justify-center rounded-lg font-semibold transition-transform duration-[120ms] ease-[var(--ease)] active:scale-[0.98] disabled:opacity-50 ${SIZES[size]} ${VARIANTS[variant]} ${outline} ${className}`}
      {...props}
    />
  );
}
