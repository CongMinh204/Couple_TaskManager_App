/**
 * The frame around what has the focus (globals.css) is for those who move with the keys. Safari draws it after a tap or a
 * click too, around whatever the app itself moves the focus to: the × of a form, the day in a calendar, the button that a
 * menu gives it back to. So the page is marked from a press until a key moves something.
 */
export function followPresses(): () => void {
  const root = document.documentElement;
  const press = () => root.toggleAttribute("data-pressed", true);
  const key = ({ key, target }: KeyboardEvent) => {
    // The keys on the screen of a phone only write.
    const writes = (target as Partial<Element>).matches?.("input, textarea") && key !== "Tab" && !key.startsWith("Arrow");
    if (!writes) root.toggleAttribute("data-pressed", false);
  };
  // On phones a form can be there before the first tap.
  if (window.matchMedia("(hover: none)").matches) press();
  const first = { capture: true };
  window.addEventListener("pointerdown", press, first);
  window.addEventListener("keydown", key, first);
  return () => {
    window.removeEventListener("pointerdown", press, first);
    window.removeEventListener("keydown", key, first);
  };
}
