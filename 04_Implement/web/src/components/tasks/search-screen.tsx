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
import { LabelDot } from "./task-bits";
import { TaskRow } from "./task-row";

const chip =
  "inline-flex h-9 flex-none items-center gap-2 rounded-lg border border-outline px-3 text-sm font-medium transition-colors min-[880px]:h-8 duration-150 ease-(--ease) aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper";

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
    <main className="flex w-full max-w-[784px] flex-col gap-4 px-4 pt-[calc(var(--clock)+4px+var(--under))] pb-10 min-[880px]:px-8 min-[880px]:pt-6">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => router.back()} aria-label={t.common.back} className="-ml-2 grid size-10 flex-none place-items-center rounded-lg hover:bg-track">
          <Icon name="back" />
        </button>
        <form
          role="search"
          className="flex h-11 flex-1 items-center gap-2 rounded-lg border border-outline bg-surface px-3 focus-within:border-ink min-[880px]:h-10"
          onSubmit={(e) => {
            e.preventDefault();
            remember();
          }}
        >
          <Icon name="search" className="flex-none text-ink-muted" />
          <input
            autoFocus
            type="search"
            autoComplete="off"
            aria-label={t.tasks.search.field}
            placeholder={t.tasks.search.field}
            value={keyword}
            maxLength={200}
            onChange={(e) => setKeyword(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-faint"
          />
        </form>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] min-[880px]:mx-0 min-[880px]:flex-wrap min-[880px]:px-0" role="group" aria-label={t.tasks.search.filter}>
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
            <LabelDot color={labelId === l.id ? undefined : l.color} />
            {l.name}
          </button>
        ))}
      </div>

      {active ? (
        <section aria-label={t.tasks.search.results} className="fade-in">
          {results.isPending && <p className="py-4 text-center text-base text-ink-muted">{t.tasks.search.searching}</p>}
          {results.isError && <p role="alert" className="py-4 text-center text-base text-danger">{t.tasks.search.failed}</p>}
          {results.isSuccess && list.length === 0 && <p className="py-8 text-center text-base text-ink-muted">{t.messages.MSG12}</p>}
          {list.length > 0 && (
            <>
              <h2 className="px-1 pb-1 text-sm text-ink-muted">{t.tasks.search.count(list.length)}</h2>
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
          <p className="px-1 text-sm text-ink-muted">
            {t.tasks.search.how}
          </p>
          {recent.length > 0 && (
            <section aria-label={t.tasks.search.recent}>
              <h2 className="px-1 pb-1 text-sm text-ink-muted">{t.tasks.search.recent}</h2>
              <ul>
                {recent.map((r) => (
                  <li key={r} className="flex items-center border-t border-hairline first:border-t-0">
                    <button type="button" onClick={() => setKeyword(r)} className="flex h-11 flex-1 items-center gap-2 px-1 text-left text-base">
                      <Icon name="clock" size={16} className="text-ink-muted" />
                      {r}
                    </button>
                    <button type="button" aria-label={t.tasks.search.forget(r)} onClick={() => removeRecent(r)} className="grid size-10 place-items-center text-ink-muted">
                      <Icon name="close" size={16} />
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
