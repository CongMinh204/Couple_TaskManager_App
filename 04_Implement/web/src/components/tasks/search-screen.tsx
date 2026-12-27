"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";
import { useLabels, useSetTaskDone } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import { addRecent, removeRecent, useRecentSearches } from "@/lib/recent-searches";
import type { TaskStatus } from "@/server/dtos/task";
import { searchTasks } from "@/services/tasks";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { labelStroke } from "./task-format";
import { TaskRow } from "./task-row";

const chip =
  "inline-flex h-8 flex-none items-center gap-1.5 rounded-full bg-track px-3 text-[13px] font-medium aria-pressed:bg-ink aria-pressed:text-paper";

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** SC-03 Search (UC-11). ownerId is the partner when searching from their view (D5). */
export function SearchScreen({ ownerId }: { ownerId?: string }) {
  const t = useTexts();
  const router = useRouter();
  const me = useSession().data;
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<TaskStatus | undefined>();
  const [labelId, setLabelId] = useState<string | undefined>();
  const recent = useRecentSearches();
  const labels = useLabels(ownerId);
  const setDone = useSetTaskDone();
  const del = useDeleteTask();
  const { isHidden } = usePendingDeletes();
  const kw = useDebounced(keyword.trim(), 250);
  const active = kw.length > 0 || !!status || !!labelId;

  const results = useQuery({
    queryKey: ["tasks", "search", ownerId ?? "me", kw, status ?? "", labelId ?? ""],
    queryFn: () => searchTasks({ keyword: kw, ownerId, status, labelId }),
    enabled: active,
  });
  const list = (results.data ?? []).filter((task) => !isHidden(task));
  const readOnly = !!ownerId && ownerId !== me?.id;
  const remember = () => addRecent(keyword);

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-3 px-[18px] pt-[calc(var(--clock)+4px+var(--under))] pb-10 min-[880px]:pt-5">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => router.back()} aria-label={t.common.back} className="grid size-10 flex-none place-items-center rounded-lg hover:bg-track">
          <Icon name="back" />
        </button>
        <form
          role="search"
          className="flex h-11 flex-1 items-center gap-2 rounded-[10px] border border-hairline bg-surface px-3 focus-within:border-ink"
          onSubmit={(e) => {
            e.preventDefault();
            remember();
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="flex-none text-ink-muted">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
          <input
            autoFocus
            type="search"
            autoComplete="off"
            aria-label={t.tasks.search.field}
            placeholder={t.tasks.search.hint}
            value={keyword}
            maxLength={200}
            onChange={(e) => setKeyword(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-muted"
          />
        </form>
      </div>

      <div className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px]" role="group" aria-label={t.tasks.search.filter}>
        {(
          [
            ["todo", t.tasks.search.open],
            ["done", t.tasks.done],
          ] as const
        ).map(([s, text]) => (
          <button key={s} type="button" className={chip} aria-pressed={status === s} onClick={() => setStatus(status === s ? undefined : s)}>
            {text}
          </button>
        ))}
        {labels.data?.map((l) => (
          <button key={l.id} type="button" className={chip} aria-pressed={labelId === l.id} onClick={() => setLabelId(labelId === l.id ? undefined : l.id)}>
            <span className="size-2 rounded-full" style={{ background: labelStroke(l.color) }} />
            {l.name}
          </button>
        ))}
      </div>

      {active ? (
        <section aria-label={t.tasks.search.results} className="fade-in">
          {results.isPending && <p className="py-4 text-center text-sm text-ink-muted">{t.tasks.search.searching}</p>}
          {results.isError && <p role="alert" className="py-4 text-center text-sm text-danger">{t.tasks.search.failed}</p>}
          {results.isSuccess && list.length === 0 && <p className="py-8 text-center text-sm text-ink-muted">{t.messages.MSG12}</p>}
          {list.length > 0 && (
            <>
              <h2 className="px-1 pb-1 text-[13px] font-semibold text-ink-muted">{t.tasks.search.count(list.length)}</h2>
              <ul onClick={remember}>
                {list.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    today=""
                    keyword={kw}
                    viewerTimeZone={me?.timeZone ?? "UTC"}
                    readOnly={readOnly}
                    onToggle={(done) => setDone.mutate({ id: task.id, done })}
                    onDelete={() => del.request(task)}
                  />
                ))}
              </ul>
            </>
          )}
        </section>
      ) : (
        <>
          <p className="px-1 text-[13px] text-ink-muted">
            {t.tasks.search.how}
          </p>
          {recent.length > 0 && (
            <section aria-label={t.tasks.search.recent}>
              <h2 className="px-1 pb-1 text-[13px] font-semibold text-ink-muted">{t.tasks.search.recent}</h2>
              <ul>
                {recent.map((r) => (
                  <li key={r} className="flex items-center border-t border-hairline first:border-t-0">
                    <button type="button" onClick={() => setKeyword(r)} className="flex h-11 flex-1 items-center gap-2 px-1 text-left text-sm">
                      <Icon name="clock" size={16} className="text-ink-muted" />
                      {r}
                    </button>
                    <button type="button" aria-label={t.tasks.search.forget(r)} onClick={() => removeRecent(r)} className="grid size-10 place-items-center text-ink-muted">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      {del.dialog}
    </main>
  );
}
