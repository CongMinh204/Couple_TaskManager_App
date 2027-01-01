import type { SVGProps } from "react";

export const FLAME =
  "M12 21c-3.6 0-6-2.4-6-5.6 0-3.1 2.2-4.7 3.4-7.4.4 1.6 1.2 2.6 2.3 3.2C12 8 13 5 15.5 3c-.3 2.8 3.5 5.6 3.5 10.6C19 18 15.8 21 12 21z";
/** The light part of the flame of a streak. */
export const FLAME_CORE = "M12.4 19.2c-1.9 0-3.1-1.2-3.1-2.8 0-1.7 1.5-2.5 2.2-4.1 1 1.4 4 2.3 4 4.4 0 1.5-1.3 2.5-3.1 2.5z";

/** Line icons, drawn on 24×24. */
const PATHS = {
  today: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 12.3l2.4 2.4 4.6-5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  timer: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 2M10 3h4" /></>,
  stats: <path d="M5 20V12M12 20V5M19 20v-7" />,
  habits: <><path d="M12 20.5v-7" /><path d="M12 13.5c0-4.2 3-7.5 8-7.5 0 4.2-3 7.5-8 7.5z" /><path d="M12 15.5c0-3.2-2.6-5.8-7-5.8 0 3.2 2.6 5.8 7 5.8z" /></>,
  gear: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
  back: <path d="M15 6l-6 6 6 6" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  snow: <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.6 4.4L12 6.8l2.4-2.4M9.6 19.6l2.4-2.4 2.4 2.4" />,
  fireworks: <path d="M12 6.2V3M12 21c0-3.2.2-5.2 0-9M15.1 7.4l2.2-2.2M8.9 7.4L6.7 5.2M16.4 10.5h3.1M7.6 10.5H4.5M15.1 13.6l2.2 2.2M8.9 13.6l-2.2 2.2" />,
  down: <path d="M6 9l6 6 6-6" />,
  palette: <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.9 0-1.5-1.2-1.7-1.2-2.9 0-.9.7-1.5 1.6-1.5h2.1a4 4 0 0 0 4-4c0-3.8-3.8-6.7-8.5-6.7M8 11h.01M11 7.5h.01M15.5 8.5h.01" />,
  sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></>,
  user: <><circle cx="12" cy="8.3" r="3.8" /><path d="M4.8 20c.7-3.7 3.6-5.6 7.2-5.6s6.5 1.9 7.2 5.6" /></>,
  camera: <><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><circle cx="12" cy="13.3" r="3.1" /></>,
  heart: <path d="M12 19.5S4 14.8 4 9.3A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 8 1.9c0 5.5-8 10.2-8 10.2z" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  copy: <path d="M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9" />,
  note: <><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>,
  noteOff: <><path d="M9 18V9M9 6l10-2v10.5M4 3.5l16 16" /><circle cx="6.5" cy="18" r="2.5" /></>,
  volumeLow: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />,
  volume: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />,
  swap: <path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5" />,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.5 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.5-3.5-8.5s1-5.9 3.5-8.5z" /></>,
  bell: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <path d="M9 6v12M15 6v12" />,
  people: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><circle cx="17" cy="9" r="2.6" /><path d="M15.5 14.2c2.6.1 4.6 1.8 5.1 4.8" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></>,
  flag: <path d="M5.5 21V4M5.5 4h11l-2.2 4 2.2 4h-11" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  repeat: <path d="M4 11V9.5a3 3 0 0 1 3-3h12M16 3.5l3 3-3 3M20 13v1.5a3 3 0 0 1-3 3H5M8 20.5l-3-3 3-3" />,
  checklist: <path d="M4 7l2 2 3-3.5M4 15l2 2 3-3.5M12 8h8M12 16h8" />,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  tag: <><path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8-9.1 9.1z" /><circle cx="8.3" cy="8.3" r="1.3" /></>,
  pencil: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  trash: <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
  archive: <path d="M3.5 4.5h17v4.5h-17zM5 9v10.5h14V9M10 13h4" />,
  restore: <path d="M5 14.5a7.5 7.5 0 1 0 1.6-7.6L4 9M4 4.5V9h4.5" />,
  signOut: <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  offline: <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-3.2-2.1M2 9a15 15 0 0 1 4.3-2.7M22 9a15 15 0 0 0-11-3.9" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  history: <><path d="M6 3.5h8.5l4 4v13H6z" /><path d="M9 12h7M9 16h5" /></>,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  cup: <><path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3" /></>,
  droplet: <path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z" />,
  book: <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" />,
  reading: <path d="M12 6.5C10 5 7.5 4.5 3.5 5v13c4-.5 6.5 0 8.5 1.5 2-1.5 4.5-2 8.5-1.5V5c-4-.5-6.5 0-8.5 1.5zM12 6.5v13" />,
  code: <path d="M8 7.5L3.5 12 8 16.5M16 7.5l4.5 4.5-4.5 4.5M13.5 5.5l-3 13" />,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
  flame: <path d={FLAME} />,
  more: <g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></g>,
  // Of a phone and its browser, as they look there.
  dots: <g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></g>,
  dotsUpright: <g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="12" cy="19" r="1.9" /></g>,
  share: <path d="M12 3v12M8 6.6L12 3l4 3.6M8.5 9.5H6.2v11h11.6v-11h-2.3" />,
  addToHome: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.2v7.6M8.2 12h7.6" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z" /></>,
  phoneSettings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M5.8 18.2l1.7-1.7M16.5 7.5l1.7-1.7" /><circle cx="12" cy="12" r="6.4" /></>,
  siteSettings: <><path d="M4 8h8M16 8h4M4 16h4M12 16h8" /><circle cx="14" cy="8" r="2" /><circle cx="10" cy="16" r="2" /></>,
} as const;

export type IconName = keyof typeof PATHS;

/** 18 px beside words that are read or pressed, 16 px beside small ones, 24 px alone on a tile. The line has 1.5 px at every size. */
export function Icon({ name, size = 18, ...props }: { name: IconName; size?: 16 | 18 | 24 } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={36 / size}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="flex-none"
      {...props}
    >
      {PATHS[name]}
    </svg>
  );
}
