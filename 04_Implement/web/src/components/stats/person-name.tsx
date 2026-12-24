import { FILL, type Person } from "./stats-format";

/** The key of the colours: who the bars, numbers and chains beside it are of. */
export function PersonName({ person: { who, name }, className }: { person: Person; className: string }) {
  return (
    <span className={`flex min-w-0 items-center ${className}`}>
      <span className={`size-[9px] flex-none rounded-full ${FILL[who]}`} />
      <span className="truncate">{name}</span>
    </span>
  );
}
