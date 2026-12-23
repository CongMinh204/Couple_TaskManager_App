"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** The place under the sidebar's tabs; null until the shell is on screen. */
export const SidebarSlot = createContext<HTMLElement | null>(null);

/** Shows its children in the sidebar, under the tabs (mockup: the small month beside the week). */
export function SidebarExtra({ children }: { children: ReactNode }) {
  const slot = useContext(SidebarSlot);
  return slot && createPortal(children, slot);
}
