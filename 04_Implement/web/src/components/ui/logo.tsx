import { useId } from "react";

/** What the New Year's lanterns have at `x`: the ribs, and a tassel under them. */
const ribs = (x: number) => `M${x} 3.5C${x - 6.5} 8 ${x - 6.5} 20 ${x} 24.5M${x} 3.5C${x + 6.5} 8 ${x + 6.5} 20 ${x} 24.5`;
const tassel = (x: number) => `M${x} 27.5v8.5M${x - 1.9} 27.5v6.5M${x + 1.9} 27.5v6.5`;

/**
 * Two overlapping circles (mockup), at Christmas two balls on strings from the top, at New Year two lanterns. Decorative
 * unless a label is given.
 */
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
      <g fill="none" strokeLinecap="round" strokeWidth={1.3} className="hidden newyear:block">
        <path d="M14 1V-999M26 1V-999" stroke="var(--accent-2)" strokeWidth={1} opacity={0.6} />
        <path d={tassel(14)} stroke="var(--accent)" className="ny-tassel" />
        <path d={tassel(26)} stroke="var(--accent-2)" className="ny-tassel" />
      </g>
      <circle cx="14" cy="14" r="11" fill="var(--accent-2)" />
      <circle cx="26" cy="14" r="11" fill="var(--accent)" />
      <circle cx="26" cy="14" r="11" fill="var(--ink)" clipPath={`url(#${clip})`} />
      <g fill="none" className="hidden noel:block">
        <path d="M14 1V-999M26 1V-999" stroke="var(--accent-2)" opacity={0.7} />
        <path d="M11.8.2h4.4a1 1 0 0 1 1 1v3h-6.4v-3a1 1 0 0 1 1-1zm12 0h4.4a1 1 0 0 1 1 1v3h-6.4v-3a1 1 0 0 1 1-1z" fill="var(--accent-2)" stroke="var(--paper)" strokeWidth={0.7} />
        <path d="M7.5 10.5a7.5 7.5 0 0 1 4-3.6M30.5 7a7.5 7.5 0 0 1 3 3.6" stroke="white" strokeWidth={1.7} strokeLinecap="round" opacity={0.6} />
      </g>
      <g fill="none" className="hidden newyear:block">
        <path d={ribs(14) + ribs(26)} stroke="var(--base-ink)" strokeWidth={0.9} opacity={0.32} />
        <g fill="var(--accent-2)" stroke="var(--sky)" strokeWidth={0.7}>
          {[10, 22].map((x) => [0.7, 23.9].map((y) => <rect key={`${x} ${y}`} x={x} y={y} width={8} height={3.4} rx={1.2} />))}
        </g>
        <path d="M6.8 11.5a7.5 7.5 0 0 1 2.6-3.8M31 7.7a7.5 7.5 0 0 1 2.4 3.6" stroke="white" strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />
      </g>
    </svg>
  );
}
