import { SantaHat } from "@/components/noel/ornaments";

/** Sizes at which the initial is not 15px. */
const LETTER: Record<number, number> = { 22: 11, 32: 13, 52: 20, 112: 46 };

/**
 * The picture of a person, or the first letter of their own name in a circle, also when they have a nickname. The
 * partner's has the second accent (mockup). `plain`: without a hat at Christmas, where the picture itself matters.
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
      className={`relative grid flex-none place-items-center rounded-full font-bold ${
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
      {!plain && <SantaHat />}
    </span>
  );
}
