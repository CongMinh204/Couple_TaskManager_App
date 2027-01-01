"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import { useTexts } from "@/i18n/use-texts";
import { canSetVolume, readVolume, setVolume, subscribeMusic } from "@/lib/focus-music";

const full = () => 1;
const never = () => false;

/** The speaker beside the song, with the volume of the music on this device. For computers. */
export function MusicVolume() {
  const t = useTexts();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const can = useSyncExternalStore(subscribeMusic, canSetVolume, never);
  const volume = useSyncExternalStore(subscribeMusic, readVolume, full);
  const percent = Math.round(volume * 100);
  if (!can) return null;
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={t.timer.volume}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="absolute top-1/2 left-[calc(100%+8px)] hidden size-7 -translate-y-1/2 place-items-center rounded-lg bg-track text-ink min-[880px]:grid"
      >
        <Icon name="volume" size={16} />
      </button>
      {/* In the body: the ring is a size container, and a fixed card inside one is not placed by the window everywhere. */}
      {open &&
        createPortal(
          <Popover
            field={button}
            label={t.timer.volume}
            side="beside"
            move={[2, 0]}
            look="flex h-12 w-64 items-center gap-3 rounded-xl px-4"
            onClose={() => setOpen(false)}
          >
            <span className="text-ink-muted">
              <Icon name="volumeLow" />
            </span>
            <input
              type="range"
              min={0}
              max={100}
              autoFocus
              value={percent}
              aria-label={t.timer.volume}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              className="volume-slider min-w-0 flex-1"
              style={{ "--filled": `${percent}%` } as React.CSSProperties}
            />
            <span className="text-ink-muted">
              <Icon name="volume" />
            </span>
          </Popover>,
          document.body,
        )}
    </>
  );
}
