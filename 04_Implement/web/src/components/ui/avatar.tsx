/** Initial in a circle; partner avatars use the second accent (mockup). */
export function Avatar({ name, size = 44, partner = false }: { name: string; size?: number; partner?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid flex-none place-items-center rounded-full font-bold ${partner ? "bg-accent-2 text-ink" : "bg-ink text-on-ink"}`}
      style={{ width: size, height: size, fontSize: Math.round(size * (size < 30 ? 0.5 : 0.4)) }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
