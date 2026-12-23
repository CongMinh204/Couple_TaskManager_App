"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { message } from "@/constants/messages";
import { taskKeys } from "@/hooks/use-tasks";
import type { DeleteScope, TaskDto } from "@/server/dtos/task";
import { api } from "@/services/api-client";
import { deleteTaskUrl } from "@/services/tasks";

/** Time the Undo bar stays before the delete is sent (BR-17). */
export const UNDO_MS = 5000;

interface Pending {
  task: TaskDto;
  scope: DeleteScope;
}

interface PendingDeletes {
  /** True while the task waits behind the Undo bar and must not be shown. */
  isHidden: (task: TaskDto) => boolean;
  removeTask: (task: TaskDto, scope: DeleteScope) => void;
}

const Ctx = createContext<PendingDeletes | null>(null);

export function usePendingDeletes(): PendingDeletes {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("PendingDeletesProvider missing");
  return ctx;
}

/**
 * UC-08: the task is hidden at once and the Undo bar (MSG07) shows for 5 seconds; only then is the
 * delete sent. A second delete sends the first one right away. Leaving the page sends it too.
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
      await api<null>(deleteTaskUrl(p.task.id, p.scope), { method: "DELETE" });
      client.removeQueries({ queryKey: taskKeys.detail(p.task.id) });
    } catch {
      setFailed(true); // MSG21: the task comes back
    } finally {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["tasks", "groups"] }),
        client.invalidateQueries({ queryKey: ["tasks", "calendar"] }),
      ]);
    }
  }, [client]);

  const removeTask = useCallback(
    (task: TaskDto, scope: DeleteScope) => {
      if (current.current) void commit();
      current.current = { task, scope };
      setPending({ task, scope });
      setFailed(false);
      timer.current = setTimeout(() => void commit(), UNDO_MS);
    },
    [commit],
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
      void fetch(deleteTaskUrl(p.task.id, p.scope), { method: "DELETE", keepalive: true });
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  useEffect(() => {
    if (!failed) return;
    const id = setTimeout(() => setFailed(false), 4000);
    return () => clearTimeout(id);
  }, [failed]);

  const isHidden = useCallback(
    (task: TaskDto) =>
      !!pending &&
      (pending.task.id === task.id ||
        (pending.scope === "series" &&
          !!pending.task.seriesId &&
          task.seriesId === pending.task.seriesId &&
          task.status === "todo")),
    [pending],
  );

  const [deleted, undoLabel] = message("MSG07").split(" · ");
  return (
    <Ctx.Provider value={{ isHidden, removeTask }}>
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
