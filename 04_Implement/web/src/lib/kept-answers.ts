import { notifyManager, onlineManager, type Query, type QueryClient, type QueryPersister } from "@tanstack/react-query";
import { isOffline, watchConnection } from "./connection";

/**
 * What the server has answered stays on the device, for when there is no connection (UC-38; README, O4). Each answer has
 * its own entry, and all are in one store of the browser named after two things: what the answers look like in this
 * version of the app, and the people they are about. The answers of any other version or person are deleted.
 */
const STORES = "kept-answers-";
const SHAPE = `${STORES}${process.env.NEXT_PUBLIC_ANSWERS}-`;
const ADDRESS = "/kept/";
const MOST = 60;
/** Several answers and quick taps are written together. */
const WAIT_MS = 500;

/** What was looked for once, a code to pair with, what belongs to the device itself, and what only asks for news. */
const PASSING = [["tasks", "search"], ["tasks", "completed"], ["pairing"], ["device"], ["timer", "look"]];

export interface Kept<T = unknown> {
  data: T;
  /** When the server said it, in ms. */
  at: number;
}

let store: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
const waiting = new Set<Query>();
/** The time of the answer that the store has to a question. */
const times = new Map<string, number>();

function keep(query: Query) {
  if (PASSING.some((key) => key.every((part, i) => query.queryKey[i] === part))) return;
  waiting.add(query);
  // Before it is known who they are about, they wait.
  if (store) timer ??= setTimeout(write, WAIT_MS);
}

async function write() {
  timer = undefined;
  const queries = [...waiting];
  waiting.clear();
  if (!store) return;
  try {
    const cache = await caches.open(store);
    for (const { queryHash, state } of queries) {
      const kept: Kept = { data: state.data, at: state.dataUpdatedAt };
      if (kept.data === undefined || times.get(queryHash) === kept.at) continue;
      await cache.put(ADDRESS + encodeURIComponent(queryHash), new Response(JSON.stringify(kept)));
      times.set(queryHash, kept.at);
    }
    // The oldest are the first.
    const all = await cache.keys();
    for (const old of all.slice(0, Math.max(0, all.length - MOST))) await cache.delete(old);
  } catch {
    // The browser gives no room, or none in a private window.
  }
}

/** Whose answers they are from now on (BR-41): those about anyone else leave the device. */
export async function keepFor(me: string, partner: string | undefined, client: QueryClient) {
  const now = `${SHAPE}${me}-${partner ?? "alone"}`;
  if (store === now) return;
  // What was written under the old name goes with it.
  if (store) client.getQueryCache().getAll().forEach(keep);
  times.clear();
  store = now;
  if (waiting.size) timer ??= setTimeout(write, WAIT_MS);
  await dropStores((name) => name.startsWith(STORES) && name !== now);
}

/** Nothing of a person who signed out stays on the device, and the app no longer opens without a connection. */
export async function forgetKept() {
  store = undefined;
  waiting.clear();
  times.clear();
  clearTimeout(timer);
  timer = undefined;
  await dropStores((name) => name.startsWith("kept-"));
}

async function dropStores(isOld: (name: string) => boolean) {
  try {
    for (const name of await caches.keys()) if (isOld(name)) await caches.delete(name);
  } catch {
    // Without a store there is nothing to forget.
  }
}

let recalling: Promise<void> | undefined;

/** Brings what was kept back into memory, where nothing newer is. */
function recall(client: QueryClient): Promise<void> {
  recalling ??= (async () => {
    const name = store ?? (await caches.keys()).find((name) => name.startsWith(SHAPE));
    if (!name) return;
    const cache = await caches.open(name);
    for (const entry of await cache.keys()) {
      const queryHash = decodeURIComponent(new URL(entry.url).pathname.slice(ADDRESS.length));
      const queryKey = JSON.parse(queryHash) as unknown[];
      if (client.getQueryData(queryKey) !== undefined) continue;
      const { data, at } = (await (await cache.match(entry))!.json()) as Kept;
      times.set(queryHash, at);
      client.setQueryData(queryKey, data, { updatedAt: at });
    }
  })()
    .catch(() => undefined)
    .finally(() => {
      recalling = undefined;
    });
  return recalling;
}

/**
 * Every question of the app goes through here. Without a connection the last answer stands in for the new one, with its
 * own time. `meta.elsewhere` of a question finds an answer in those to others: a task in the lists.
 */
export const orKept: QueryPersister = async (queryFn, context, query) => {
  try {
    return await queryFn(context);
  } catch (error) {
    if (!isOffline()) throw error;
    const { client } = context;
    if (query.state.data === undefined) await recall(client);
    const { data, dataUpdatedAt } = query.state;
    const elsewhere = query.meta?.elsewhere as ((client: QueryClient) => Kept | undefined) | undefined;
    const kept = data !== undefined ? { data, at: dataUpdatedAt } : elsewhere?.(client);
    if (!kept) throw error;
    // Once it has taken its place. It is asked for again when the connection is back, however new it is.
    notifyManager.schedule(() => query.setState({ dataUpdatedAt: kept.at, isInvalidated: true }));
    return kept.data;
  }
};

/** Keeps each new answer, and lets the screens ask again when the connection is back. */
export function keepAnswers(client: QueryClient) {
  onlineManager.setEventListener((setOnline) => {
    const tell = () => setOnline(!isOffline());
    tell();
    return watchConnection(tell);
  });
  return client.getQueryCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "success") keep(event.query);
  });
}
