import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-ink text-on-ink",
  secondary: "bg-track text-ink",
  danger: "border-danger bg-transparent text-danger",
  /** Does what cannot be undone. */
  red: "bg-danger text-on-danger",
} as const;

const SMALL = "flex-none gap-2 px-4 whitespace-nowrap";
const SIZES = {
  full: "h-11 w-full gap-2 px-4",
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
  const outline = variant === "danger" ? "border" : "";
  return (
    <button
      type="button"
      className={`flex items-center justify-center rounded-lg font-medium transition-[scale,opacity] duration-150 ease-(--ease) active:scale-[0.98] disabled:opacity-50 ${SIZES[size]} ${VARIANTS[variant]} ${outline} ${className}`}
      {...props}
    />
  );
}
