"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { message } from "@/constants/messages";
import { taskKeys } from "@/hooks/use-tasks";
import { statKeys } from "@/hooks/use-statistics";
import { timerKeys } from "@/hooks/use-timer";
import type { DeleteScope, TaskDto } from "@/server/dtos/task";
import type { HistorySessionDto, TimerSessionDto } from "@/server/dtos/timer";
import { api } from "@/services/api-client";
import { deleteTaskUrl } from "@/services/tasks";
import { deleteSessionUrl } from "@/services/timer";

/** Time the Undo bar stays before the delete is sent (BR-17). */
export const UNDO_MS = 5000;

type Row = TaskDto | TimerSessionDto | HistorySessionDto;

interface Pending {
  id: string;
  url: string;
  hides: (row: Row) => boolean;
}

interface PendingDeletes {
  /** True while the task or focus session waits behind the Undo bar and must not be shown. */
  isHidden: (row: Row) => boolean;
  removeTask: (task: TaskDto, scope: DeleteScope) => void;
  removeSession: (id: string) => void;
}

const Ctx = createContext<PendingDeletes | null>(null);

export function usePendingDeletes(): PendingDeletes {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("PendingDeletesProvider missing");
  return ctx;
}

/**
 * UC-08, UC-25: the row is hidden at once and the Undo bar (MSG07) shows for 5 seconds; only then is
 * the delete sent. A second delete sends the first one right away. Leaving the page sends it too.
 */
export function PendingDeletesProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [pending, setPending] = useState<Pending | null>(null);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const current = useRef<Pending | null>(null);

  const commit = useCallback(async () => {
    clearTimeout(timer.current);
    const p = current.current;
    current.current = null;
    setPending(null);
    if (!p) return;
    try {
      await api<null>(p.url, { method: "DELETE" });
      client.removeQueries({ queryKey: taskKeys.detail(p.id) });
    } catch {
      setFailed(true); // MSG21: the row comes back
    } finally {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["tasks", "groups"] }),
        client.invalidateQueries({ queryKey: ["tasks", "calendar"] }),
        client.invalidateQueries({ queryKey: timerKeys.all }),
        client.invalidateQueries({ queryKey: statKeys.all }),
      ]);
    }
  }, [client]);

  const remove = useCallback(
    (p: Pending) => {
      if (current.current) void commit();
      current.current = p;
      setPending(p);
      setFailed(false);
      timer.current = setTimeout(() => void commit(), UNDO_MS);
    },
    [commit],
  );
  const removeTask = useCallback(
    (task: TaskDto, scope: DeleteScope) =>
      remove({
        id: task.id,
        url: deleteTaskUrl(task.id, scope),
        hides: (row) =>
          row.id === task.id ||
          (scope === "series" && !!task.seriesId && "seriesId" in row && row.seriesId === task.seriesId && row.status === "todo"),
      }),
    [remove],
  );
  const removeSession = useCallback(
    (id: string) => remove({ id, url: deleteSessionUrl(id), hides: (row) => row.id === id }),
    [remove],
  );

  const undo = () => {
    clearTimeout(timer.current);
    current.current = null;
    setPending(null);
  };

  useEffect(() => {
    const flush = () => {
      const p = current.current;
      if (!p) return;
      current.current = null;
      clearTimeout(timer.current);
      void fetch(p.url, { method: "DELETE", keepalive: true });
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  useEffect(() => {
    if (!failed) return;
    const id = setTimeout(() => setFailed(false), 4000);
    return () => clearTimeout(id);
  }, [failed]);

  const isHidden = useCallback((row: Row) => !!pending?.hides(row), [pending]);

  const [deleted, undoLabel] = message("MSG07").split(" · ");
  return (
    <Ctx.Provider value={{ isHidden, removeTask, removeSession }}>
      {children}
      {(pending || failed) && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-[calc(var(--tab-bar)+8px)] z-20 mx-auto flex w-[calc(100%-36px)] max-w-[400px] items-center gap-3 rounded-lg bg-ink px-4 py-2.5 text-sm text-on-ink shadow-lg min-[880px]:bottom-6"
        >
          {pending ? (
            <>
              <span className="flex-1">{deleted}</span>
              <button type="button" onClick={undo} className="font-bold text-on-ink underline underline-offset-2">
                {undoLabel}
              </button>
            </>
          ) : (
            <span className="flex-1">{message("MSG21")}</span>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}
