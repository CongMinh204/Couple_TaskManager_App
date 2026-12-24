/**
 * What is open over a screen is also in its address, so that Back closes it and a reload keeps it. Next.js follows
 * these changes without asking the server for anything.
 */

const listeners = new Set<() => void>();

/** What is open, in the order it was opened: one step of Back for each. */
const layers = (): string[] => (window.history.state as { layers?: string[] } | null)?.layers ?? [];

/** Steps of Back that are on their way: one press of Esc can close two layers. */
let leaving = 0;

function write(method: "pushState" | "replaceState", open: string[], url: string) {
  // The whole address: the service worker keeps the page it is told, and would take "#settings" for its own file.
  window.history[method]({ layers: open }, "", new URL(url, window.location.href).href);
  listeners.forEach((l) => l());
}

/** Opens a layer, or goes deeper into it: Back returns. */
export const openAt = (layer: string, url: string) => write("pushState", [...layers(), layer], url);

/** Shows something else in the same place. */
export const changeTo = (url: string) => write("replaceState", layers(), url);

/** Closes a layer and what was opened after it. If the address itself was loaded, `url` is what is behind it. */
export function closeLayer(layer: string, url: string) {
  const at = layers().indexOf(layer);
  if (at < 0) return changeTo(url);
  const steps = layers().length - leaving - at;
  if (steps <= 0) return;
  if (!leaving) window.addEventListener("popstate", () => (leaving = 0), { once: true });
  leaving += steps;
  window.history.go(-steps);
}

export function subscribeAddress(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  window.addEventListener("hashchange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener("hashchange", listener);
  };
}
