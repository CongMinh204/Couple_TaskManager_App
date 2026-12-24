import { FLAME } from "@/components/ui/icons";

/** The mark of a streak; `lit` while it goes on. */
export function Flame({ lit, className }: { lit: boolean; className: string }) {
  return (
    <svg viewBox="4.9 2 15.6 20" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true" className={`flex-none ${className}`}>
      {lit ? (
        <>
          <path d={FLAME} className="fill-accent stroke-ink" />
          <path
            d="M12.4 19.2c-1.9 0-3.1-1.2-3.1-2.8 0-1.7 1.5-2.5 2.2-4.1 1 1.4 4 2.3 4 4.4 0 1.5-1.3 2.5-3.1 2.5z"
            className="fill-paper"
          />
        </>
      ) : (
        <path d={FLAME} strokeDasharray="2.6 2.4" className="fill-none stroke-ink-muted" />
      )}
    </svg>
  );
}
