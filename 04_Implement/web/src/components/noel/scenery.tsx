/**
 * What stands in the snow of the Christmas palettes: parts for an SVG. Each one stands on its place, and its size is a
 * factor. Their colours are those of `.scene` in globals.css, besides wood, light and carrots.
 */
interface Place {
  x: number;
  y: number;
  size: number;
}
const at = ({ x, y, size }: Place) => `translate(${x} ${y}) scale(${size})`;

const WOOD = "#5b3a22";
const LIGHT = "#ffd772";

/** The snow on the ground from left to right: `height` is the bottom, and `hill` the way from the top. */
export function Ground({ hill, from = 0, width, height, fill }: { hill: (x: number) => number; from?: number; width: number; height: number; fill: string }) {
  let line = "";
  for (let x = from; x <= width + 6; x += 6) line += `L${x} ${hill(x).toFixed(1)}`;
  return <path d={`M${from} ${height}${line}L${width + 6} ${height}z`} fill={fill} />;
}

/** `bare`: far away, without snow on it. */
export function Pine({ bare = false, fill = "var(--tree)", ...place }: Place & { bare?: boolean; fill?: string }) {
  return (
    <g transform={at(place)}>
      <path d="M-2.5 1v-8h5v8z" fill={WOOD} />
      <path
        d="M0-48c3 8 8 13 13 17-3 .5-5 .3-7-.5 4 7 9 11 14 13-3.5 1-7 .8-10-.5 4 6 9 9.5 15 12-8 3.5-42 3.5-50 0 6-2.5 11-6 15-12-3 1.3-6.5 1.5-10 .5 5-2 10-6 14-13-2 .8-4 1-7 .5 5-4 10-9 13-17z"
        fill={fill}
      />
      {!bare && (
        <path
          d="M0-48c2.5 6.5 6.5 11.5 10.5 15-2.5.2-4-.8-5.5-2-1 1.8-2.8 1.5-4 .2-1.8 1.8-3.5 1.3-4.5-.2-1.8 1.6-4 2-6.5 2C-6-36.5-2.5-41.5 0-48zM7-29c2 3.5 5 6.5 8.5 8.8-3 .2-5.5-.8-7-2.3-1.5 1.2-3 .8-4-.4zM-7-29c-2.5 4-5 6.6-8.5 8.8 3 .2 5.5-.6 7.5-2.8 1.5.9 2.6.6 3.4-.8zM10-13c2.5 3.3 6 5.7 10 7.5-4 .8-8 .3-10.5-2-1.8 1-3.2.4-4.2-.8zM-10-13c-2.5 3.3-6 5.7-10 7.5 4 .8 8.2 0 10.7-2.3 1.6 1 3 .6 4-.5z"
          fill="var(--snow)"
        />
      )}
    </g>
  );
}

/** With its lamp on. */
export function House(place: Place) {
  return (
    <g transform={at(place)}>
      <path d="M31-34v-17h8v24z" fill="#7a4a2b" />
      <path d="M29-54.5q6-3 12 0v4.5H29z" fill="var(--snow)" />
      <path d="M4 0v-22L23-40l19 18V0z" fill="var(--berry)" />
      <path d="M4-6h38v6H4z" opacity={0.16} />
      <path d="M-3-20.5 21-43.5q2-1.8 4 0l24 23c2 3.5-2.5 7-6 3.5L23-36 3-17c-3.5 3.5-8 0-6-3.5z" fill="var(--snow)" />
      <rect x={8} y={-18} width={13} height={11} rx={1.5} fill={LIGHT} />
      <path d="M14.5-18v11M8-12.5h13" stroke="var(--berry)" strokeWidth={1.5} />
      <path d="M27 0v-13a5 5 0 0 1 10 0V0z" fill={WOOD} />
      <circle cx={35} cy={-7} r={0.9} fill={LIGHT} />
    </g>
  );
}

/** In a box of 34 × 26, with the brim at the bottom. `line`: around the white parts, on a light ground. */
export function HatShape({ fill = "var(--berry)", line }: { fill?: string; line?: string }) {
  return (
    <>
      <path d="M3 20C4 9 12 1 21 2.5c6 1 9 6.5 8.5 12C27.5 11 25 9.8 23 10c2.5 3 3.5 6.5 3.5 10z" fill={fill} />
      <g fill="white" stroke={line} strokeWidth={line && 0.9}>
        <rect x={0.8} y={17.5} width={28} height={7.5} rx={3.7} />
        <circle cx={29.3} cy={16} r={3.9} />
      </g>
    </>
  );
}

export function Snowman({ scarf, hat, ...place }: Place & { scarf: string; hat: string }) {
  return (
    <g transform={at(place)}>
      <g fill="var(--snow)">
        <circle cy={-9} r={9.5} />
        <circle cy={-24} r={7} />
      </g>
      <path d="M4-17a9.5 9.5 0 0 1-4 17.4 12 12 0 0 0 4-17.4zM3-30.3A7 7 0 0 1 2-17.5 9 9 0 0 0 3-30.3z" fill="var(--tree)" opacity={0.13} />
      <path d="M-6.5-19.5q6.5 4 13 0v3.5q-6.5 4-13 0z" fill={scarf} />
      <path d="M2.5-16.5 6-8l-4 1-2.5-8.5z" fill={scarf} />
      <g fill="#23302b">
        <circle cx={-2.5} cy={-25.5} r={1} />
        <circle cx={2.5} cy={-25.5} r={1} />
        <circle cy={-11.5} r={1} />
        <circle cy={-7} r={1} />
      </g>
      <path d="M0-23.8l5.5 1.2-5.5 1z" fill="#e8772e" />
      <g transform="translate(-7.6 -40.5) scale(.5)">
        <HatShape fill={hat} />
      </g>
    </g>
  );
}

/** The two of them, one on each side of `x`. */
export function Couple({ x, y, size, apart }: Place & { apart: number }) {
  const [one, other] = ["var(--berry)", "var(--accent-2)"];
  return (
    <>
      <Snowman x={x - apart} y={y} size={size} scarf={one} hat={other} />
      <Snowman x={x + apart} y={y} size={size} scarf={other} hat={one} />
    </>
  );
}
