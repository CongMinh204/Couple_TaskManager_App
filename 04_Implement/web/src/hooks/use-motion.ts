"use client";

import { createContext, useCallback, useContext, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { isStill, leave, move, placeOf, type Place } from "@/lib/motion";

/** Between one card that comes in and the next, in ms. */
const STEP = 50;
/** The most turns that something waits: a long list does not take longer than this. */
const LAST = 6;

/** For the `rise` class: the place of a block among those that come one after the other. */
export const turnStyle = (place: number) => ({ "--turn": Math.min(place, LAST) }) as CSSProperties;

/** When the card around a part comes in, on the clock of `performance.now()`: its parts follow it. Infinity: not yet. */
export const Turn = createContext(0);

/** The turns of cards that come in one after the other, from now on. One that is added later has not to wait. */
export function useTurns(): (index: number) => number {
  const [opened] = useState(() => performance.now());
  return (index) => opened + index * STEP;
}

/** The same for what can be further down the page: it stands still until the element with the ref comes on the screen. */
export function useTurnsOnceSeen() {
  const [opened, setOpened] = useState(Infinity);
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const open = () => setOpened(performance.now());
    if (el.getBoundingClientRect().top < innerHeight) return open();
    const observer = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      observer.disconnect();
      open();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, (index: number) => opened + index * STEP] as const;
}

/** Plays once, when the component appears, is `ready` and knows its turn. `wait`: ms until the turn of its card. */
export function useAppear(play: (wait: number) => void, ready = true) {
  const turn = useContext(Turn);
  const appear = useEffectEvent(() => {
    if (!isStill()) play(Math.max(0, turn - performance.now()));
  });
  const begins = ready && turn < Infinity;
  useLayoutEffect(() => {
    if (begins) appear();
  }, [begins]);
}

/** Runs when `value` is not what it was, and not when the component appears. */
export function useChange<T>(value: T, run: (was: T) => void) {
  const last = useRef(value);
  const changed = useEffectEvent(run);
  useLayoutEffect(() => {
    const was = last.current;
    last.current = value;
    if (was !== value) changed(was);
  }, [value]);
}

/** The element fades when it is taken off the page, but not together with the screen around it. */
export function useLeave(ref: RefObject<HTMLElement | null>, to: string) {
  const goodbye = useEffectEvent((el: HTMLElement) => {
    const { parentElement: parent } = el;
    const place = placeOf(el);
    // Its component is on the way out: a moment later the page is what it will be.
    queueMicrotask(() => {
      if (parent?.isConnected && !el.isConnected) leave(el, parent, place, to);
    });
  });
  useLayoutEffect(() => {
    const el = ref.current!;
    return () => goodbye(el);
  }, [ref]);
}

const FROM = { below: "translateY(10px)", left: "translateX(-10px)", right: "translateX(10px)" };
/** The side that the cards of a list come from. */
export type Side = keyof typeof FROM;

/**
 * The cards of a list come in one after the other. Later, one that is added comes in alone, and the others glide to
 * their new places. `ids` has an id for each child of the list, which must be positioned. Nothing moves until `ready`.
 * `first`: the turn of the first card, when something comes before the list.
 */
export function useCards(list: RefObject<HTMLElement | null>, ids: string[], side: Side = "below", ready = true, first = 0) {
  const places = useRef(new Map<string, Place>());
  const order = ids.join();
  /** Without those that are on their way out, which are `inert`. */
  const cards = () => ([...list.current!.children] as HTMLElement[]).filter((card) => !card.inert);
  const look = useEffectEvent(() => {
    const all = cards();
    return new Map(ids.map((id, i) => [id, placeOf(all[i])]));
  });

  const arrange = useEffectEvent(() => {
    const before = places.current;
    const all = cards();
    places.current = look();
    ids.forEach((id, i) => {
      const card = all[i];
      const [old, now] = [before.get(id), places.current.get(id)!];
      if (!old) {
        const from = { opacity: 0, transform: FROM[before.size ? "below" : side] };
        move(card, [from, { opacity: 1, transform: "none" }], { duration: 440, delay: before.size ? 0 : STEP * Math.min(first + i, LAST) });
      } else if (old.x !== now.x || old.y !== now.y) {
        move(card, [{ transform: `translate(${old.x - now.x}px, ${old.y - now.y}px)` }, { transform: "none" }], { duration: 360 });
      }
    });
  });

  useLayoutEffect(() => {
    if (ready) arrange();
  }, [order, ready]);
  useLayoutEffect(() => {
    // The window changes places too, and nothing glides then.
    if (!ready) return;
    const observer = new ResizeObserver(() => {
      places.current = look();
    });
    observer.observe(list.current!);
    return () => observer.disconnect();
  }, [list, ready]);
}

/**
 * The light part of a switch (the `::before` of the pressed button) slides over from the button that was pressed
 * before. `value`: what is pressed now. `from`: the place in the group of the button that was pressed when this
 * switch was last on screen.
 */
export function useSlidingPill(group: RefObject<HTMLElement | null>, value: unknown, from?: number) {
  const last = useRef<{ value: unknown; place: Place }>(undefined);
  useLayoutEffect(() => {
    const now = group.current?.querySelector<HTMLElement>(":scope > [aria-pressed=true]");
    if (!now) return;
    const before = last.current;
    last.current = { value, place: placeOf(now) };
    const old = from === undefined ? undefined : (group.current!.children[from] as HTMLElement | undefined);
    const was = before ? (before.value === value ? undefined : before.place) : old && placeOf(old);
    if (!was || (was.x === now.offsetLeft && was.y === now.offsetTop)) return;
    const origin = { transformOrigin: "0 0" };
    const start = `translate(${was.x - now.offsetLeft}px, ${was.y - now.offsetTop}px) scaleX(${was.width / now.offsetWidth})`;
    move(now, [{ transform: start, ...origin }, { transform: "none", ...origin }], { duration: 240, pseudoElement: "::before" });
  });
}
