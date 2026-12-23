"use client";

import type { ComponentType } from "react";
import type { SessionUserDto, Settings } from "@/server/dtos/session";
import { CleanPopup, ExportPopup } from "./data-popups";
import { LabelPopup } from "./label-popup";
import { CodePopup, NicknamePopup, UnpairPopup } from "./pairing-popups";
import { PhotoPopup } from "./photo-popup";
import { BellPopup, LengthsPopup, SongsPopup } from "./timer-popups";

export interface PopupProps {
  me: SessionUserDto;
  settings: Settings;
  timeZone: string;
  onClose: () => void;
  /** Shows a short message over Settings. */
  say: (text: string) => void;
}

const POPUPS: Record<string, ComponentType<PopupProps>> = {
  "account/photo": PhotoPopup,
  "pairing/nickname": NicknamePopup,
  "pairing/code": CodePopup,
  "pairing/unpair": UnpairPopup,
  "timer/lengths": LengthsPopup,
  "timer/songs": SongsPopup,
  "timer/bell": BellPopup,
  "data/export": ExportPopup,
  "data/clean": CleanPopup,
};

/** The popup that the address names (see use-settings-place): a change that needs more than a switch. */
export function SettingsPopup({ place, ...props }: PopupProps & { place: string }) {
  const Named = POPUPS[place];
  if (Named) return <Named {...props} />;
  const [section, id] = place.split("/");
  return section === "labels" ? <LabelPopup id={id} {...props} /> : null;
}
