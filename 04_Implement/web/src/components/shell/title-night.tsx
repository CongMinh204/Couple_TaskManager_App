import { HanoiTitle } from "@/components/new-year/hanoi";
import { TitleSky } from "@/components/noel/night-sky";

/**
 * The night that the palettes of a feast have behind the title of a phone's tab, which must be `relative` and in the
 * `night-top` class, `--top` under the edge of the page. `className` has the way to the sides of the screen. `lonePine`:
 * false when much is at the right of the title.
 */
export const TitleNight = ({ className, lonePine }: { className: string; lonePine?: boolean }) => (
  <>
    <TitleSky className={className} lonePine={lonePine} />
    <HanoiTitle className={className} />
  </>
);
