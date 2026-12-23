"use client";

import { useSyncExternalStore } from "react";
import { changeTo, closeLayer, openAt, subscribeAddress } from "@/lib/address";

/** Settings is a window over any screen. What it shows is in the hash: "#settings/timer/bell" is a popup of Hẹn giờ. */
export const SETTINGS_SECTIONS = ["account", "pairing", "general", "reminders", "timer", "labels", "data"] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

const WINDOW = "settings";
/** On phones a section takes the place of the list of sections, and Back returns to it. */
const SECTION = "settings-section";
const POPUP = "settings-popup";

const address = (...parts: (string | undefined)[]) => [`#${WINDOW}`, ...parts.filter(Boolean)].join("/");
const readHash = () => window.location.hash;

/** Null while Settings is closed. */
export function useSettingsPlace() {
  const [name, section, popup] = useSyncExternalStore(subscribeAddress, readHash, () => "").split("/");
  if (name !== address()) return null;
  return { section: SETTINGS_SECTIONS.find((s) => s === section), popup };
}

export const openSettings = (section?: SettingsSection, popup?: string) => openAt(WINDOW, address(section, popup));
export const closeSettings = () => closeLayer(WINDOW, window.location.pathname + window.location.search);

export const openSection = (section: SettingsSection) => openAt(SECTION, address(section));
export const changeSection = (section: SettingsSection) => changeTo(address(section));
export const closeSection = () => closeLayer(SECTION, address());

export const openPopup = (section: SettingsSection, popup: string) => openAt(POPUP, address(section, popup));
export const closePopup = (section: SettingsSection) => closeLayer(POPUP, address(section));
