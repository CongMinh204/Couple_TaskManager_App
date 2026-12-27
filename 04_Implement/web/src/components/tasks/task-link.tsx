"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { openTask } from "@/hooks/use-task-place";
import { isOffline } from "@/lib/connection";

/**
 * To the details of a task: a popup over the screen on computers, their own page on phones. With `popup`, or without a
 * connection, they do not leave the screen on phones either.
 */
export function TaskLink({ id, popup = false, ...props }: { id: string; popup?: boolean } & Omit<ComponentProps<typeof Link>, "href" | "onNavigate">) {
  return (
    <Link
      {...props}
      href={`/tasks/${id}`}
      // Not called for a new tab or window.
      onNavigate={(e) => {
        if (!popup && !isOffline() && !window.matchMedia("(min-width: 880px)").matches) return;
        e.preventDefault();
        openTask(id);
      }}
    />
  );
}
