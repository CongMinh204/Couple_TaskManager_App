import { Icon } from "@/components/ui/icons";

/** A ✓ that is drawn once the day is `done`, `after` ms later, and goes quickly. */
export function Tick({ done, after, className }: { done: boolean; after: number; className: string }) {
  return (
    <Icon
      name="check"
      strokeWidth={2.5}
      style={{ transitionDelay: done ? `${after}ms` : "0ms" }}
      // The line of the icon is 19.8 long.
      className={`flex-none [stroke-dasharray:20_30] ease-(--ease) ${
        done ? "transition-[stroke-dashoffset] duration-300" : "opacity-0 transition-[stroke-dashoffset,opacity] duration-150 [stroke-dashoffset:21]"
      } ${className}`}
    />
  );
}
