import { afterEach, describe, expect, it, vi } from "vitest";
import { followPresses } from "./focus-frame";

/** A page that is used, on a phone or on a computer. */
function page({ phone = false } = {}) {
  const marks = new Set<string>();
  const window = Object.assign(new EventTarget(), { matchMedia: () => ({ matches: phone }) });
  const documentElement = { toggleAttribute: (name: string, on: boolean) => (on ? marks.add(name) : marks.delete(name)) };
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", { documentElement });
  const stop = followPresses();
  const does = (type: string, more = {}) => window.dispatchEvent(Object.assign(new Event(type), more));
  return {
    stop,
    press: () => does("pointerdown"),
    /** In a field that is written in, or elsewhere. */
    key: (key: string, inField = false) => {
      const event = Object.assign(new Event("keydown"), { key });
      Object.defineProperty(event, "target", { value: { matches: () => inField } });
      window.dispatchEvent(event);
    },
    /** No frame around what has the focus. */
    plain: () => marks.has("data-pressed"),
  };
}

afterEach(() => void vi.unstubAllGlobals());

describe("the frame around what has the focus", () => {
  it("goes with a press, and comes back with a key", () => {
    const { press, key, plain } = page();
    expect(plain()).toBe(false);
    press();
    expect(plain()).toBe(true);
    key("Tab");
    expect(plain()).toBe(false);
    press();
    key("Escape");
    expect(plain()).toBe(false);
  });

  it("does not come back with what is written in a field, but when a key leaves it", () => {
    const { press, key, plain } = page();
    press();
    for (const letter of ["a", " ", "Enter"]) key(letter, true);
    expect(plain()).toBe(true);
    key("ArrowDown", true);
    expect(plain()).toBe(false);
    press();
    key("Tab", true);
    expect(plain()).toBe(false);
  });

  it("is not there on a phone from the start", () => {
    const { key, plain } = page({ phone: true });
    expect(plain()).toBe(true);
    // One with a keyboard.
    key("Tab");
    expect(plain()).toBe(false);
  });

  it("is left alone afterwards", () => {
    const { stop, press, plain } = page();
    stop();
    press();
    expect(plain()).toBe(false);
  });
});
