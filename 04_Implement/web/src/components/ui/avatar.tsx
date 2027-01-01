import { LeafHat } from "@/components/new-year/ornaments";
import { SantaHat } from "@/components/noel/ornaments";

/** Sizes at which the initial is not 15px. */
const LETTER: Record<number, number> = { 20: 12, 32: 13, 36: 15, 48: 18, 64: 22, 112: 44 };

/**
 * The picture of a person, or the first letter of their own name in a circle, also when they have a nickname. The
 * partner's has the second accent (mockup). `plain`: without the hat of a feast, where the picture itself matters.
 */
export function Avatar({
  name,
  src,
  size,
  partner = false,
  plain = false,
}: {
  name: string;
  src?: string | null;
  size: number;
  partner?: boolean;
  plain?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={`relative grid flex-none place-items-center rounded-full font-medium ${
        partner ? "bg-accent-2 text-on-accent-2" : "bg-ink text-on-ink"
      }`}
      style={{ width: size, height: size, fontSize: LETTER[size] ?? 15 }}
    >
      {/* Shows until the picture is there, and offline. */}
      {name.trim().charAt(0).toUpperCase() || "?"}
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- already small, and only the signed-in user may read it
        <img key={src} src={src} alt="" className="absolute inset-0 size-full rounded-full object-cover" />
      )}
      {!plain && (
        <>
          <SantaHat />
          <LeafHat partner={partner} />
        </>
      )}
    </span>
  );
}
