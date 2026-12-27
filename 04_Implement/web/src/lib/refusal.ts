import { checkConnection, isOffline } from "./connection";

/** Without a connection nothing can be changed (UC-38, BR-36): whoever tries is told why. */
let tell: ((from: Element) => void) | undefined;

/** `from` is what was pressed. */
export function onRefusal(listener: (from: Element) => void) {
  tell = listener;
  return () => {
    if (tell === listener) tell = undefined;
  };
}

/** To be asked before a change that is no press on something marked with `data-changes`: a swipe, a key. */
export function isRefused(from: Element): boolean {
  if (!isOffline()) return false;
  tell?.(from);
  void checkConnection();
  return true;
}
