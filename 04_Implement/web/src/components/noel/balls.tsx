import { useId } from "react";
import { Heart } from "./scenery";

/* The two balls of the logo, large. In these drawings a ball is 100 units wide. */

/** `x`: its middle. `string`: so far up goes the one that it hangs on. `bare`: only the circle. */
export function Ball({ x = 50, fill, string = 0, shine = true, bare = false }: { x?: number; fill: string; string?: number; shine?: boolean; bare?: boolean }) {
  return (
    <>
      {string > 0 && <path d={`M${x}-5V${-string}`} stroke="var(--accent-2)" />}
      <circle cx={x} cy={50} r={50} fill={fill} />
      {!bare && (
        <>
          {shine && (
            <path d={`M${x - 32.4} 18.7A45 45 0 0 1 ${x - 13.9} 7.2`} fill="none" stroke="white" strokeWidth={2.5} strokeLinecap="round" opacity={0.5} />
          )}
          <rect x={x - 8.5} y={-6.1} width={17} height={8.5} rx={2.2} fill="var(--accent-2)" stroke="var(--sky)" strokeWidth={0.9} />
        </>
      )}
    </>
  );
}

/**
 * Both, as large as their parent, which must be positioned and `1 + apart` times as wide as it is high. `apart` is the way
 * from one middle to the other. On the night they are of glass, with a `heart` of this size where they meet; `bare` ones
 * lie on the page.
 */
export function Pair({ apart, string, bare = false, heart = 0 }: { apart: number; string?: number; bare?: boolean; heart?: number }) {
  const lens = useId();
  const width = 100 * (1 + apart);
  const second = 50 + 100 * apart;
  return (
    <>
      <svg viewBox={`0 0 ${width} 100`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        <clipPath id={lens}>
          <circle cx={50} cy={50} r={50} />
        </clipPath>
        <Ball fill="var(--accent-2)" string={string} bare={bare} />
        <Ball x={second} fill="var(--accent)" string={string} bare={bare} shine={false} />
        <circle cx={second} cy={50} r={50} fill={bare ? "var(--ink)" : "var(--cream)"} clipPath={`url(#${lens})`} />
      </svg>
      {heart > 0 && <Heart style={{ left: `${50 - (900 * heart) / width}%`, top: `${50 - 8.5 * heart}%`, width: `${(1800 * heart) / width}%` }} />}
    </>
  );
}
