import { useId } from "react";

/** Two overlapping circles (mockup). Decorative unless a label is given. */
export function Logo({ width = 80, label }: { width?: number; label?: string }) {
  const clip = useId();
  return (
    <svg
      width={width}
      height={Math.round(width * 0.7)}
      viewBox="0 0 40 28"
      className="flex-none"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx="14" cy="14" r="11" />
        </clipPath>
      </defs>
      <circle cx="14" cy="14" r="11" fill="var(--accent-2)" />
      <circle cx="26" cy="14" r="11" fill="var(--accent)" />
      <circle cx="26" cy="14" r="11" fill="var(--ink)" clipPath={`url(#${clip})`} />
    </svg>
  );
}
