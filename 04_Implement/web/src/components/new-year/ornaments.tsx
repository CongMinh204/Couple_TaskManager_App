/* What the New Year palette puts on the usual parts. Each is always on the page, and shown by CSS, as those of Christmas. */

/** The leaf hat of Vietnam on the picture of a person, which must be positioned. Its band tells the two apart. */
export function LeafHat({ partner }: { partner: boolean }) {
  return (
    <svg
      viewBox="0 0 44 21"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pointer-events-none absolute -top-[43%] -left-[18%] hidden w-[122%] -rotate-9 overflow-visible newyear:block"
    >
      <path
        d="M22 1.2C23 1.2 23.8 1.7 24.8 2.7 30 8 37 13 43 17.2 36 21 8 21 1 17.2 7 13 14 8 19.2 2.7 20.2 1.7 21 1.2 22 1.2z"
        strokeWidth={1.1}
        className="fill-[color-mix(in_srgb,var(--accent-2)_34%,white)] stroke-[color-mix(in_srgb,var(--base-ink)_52%,transparent)]"
      />
      <path
        d="M17.5 5.2Q22 6.8 26.5 5.2M12.5 9.6Q22 12.6 31.5 9.6M7.5 13.4Q22 17.6 36.5 13.4"
        strokeWidth={0.9}
        opacity={0.8}
        className="stroke-[color-mix(in_srgb,var(--accent-2)_72%,var(--base-ink))]"
      />
      <path d="M2.8 17.1Q22 21.8 41.2 17.1" stroke={partner ? "var(--base-ink)" : "var(--accent)"} strokeWidth={2.1} />
    </svg>
  );
}

/** Peach blossom on the corner of a dark button, which must be positioned. It is painted with the other flowers (lib/new-year). */
export function Sprig() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-5 -right-[17px] hidden size-10 origin-[78%_74%] animate-[ny-bloom_5.2s_ease-in-out_infinite] bg-(image:--sprig) bg-size-[100%] newyear:block"
    />
  );
}
