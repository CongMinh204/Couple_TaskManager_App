import { useId } from "react";

/** Two overlapping circles (mockup), at Christmas two balls on strings from the top. Decorative unless a label is given. */
export function Logo({ width = 80, label }: { width?: number; label?: string }) {
  const clip = useId();
  return (
    <svg
      width={width}
      height={Math.round(width * 0.7)}
      viewBox="0 0 40 28"
      className="flex-none overflow-visible"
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
      <g fill="none" className="hidden noel:block">
        <path d="M14 1V-999M26 1V-999" stroke="var(--accent-2)" opacity={0.7} />
        <path d="M11.8.2h4.4a1 1 0 0 1 1 1v3h-6.4v-3a1 1 0 0 1 1-1zm12 0h4.4a1 1 0 0 1 1 1v3h-6.4v-3a1 1 0 0 1 1-1z" fill="var(--accent-2)" stroke="var(--paper)" strokeWidth={0.7} />
        <path d="M7.5 10.5a7.5 7.5 0 0 1 4-3.6M30.5 7a7.5 7.5 0 0 1 3 3.6" stroke="white" strokeWidth={1.7} strokeLinecap="round" opacity={0.6} />
      </g>
    </svg>
  );
}
