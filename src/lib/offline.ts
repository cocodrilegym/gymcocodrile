import { supabase } from "@/integrations/supabase/client";

/**
 * Offline-first write queue.
 *
 * Every mutation the training screen performs is written through here. If the
 * device is offline (or the request fails) the row is parked in localStorage
 * and replayed as soon as connectivity returns. All rows carry a client
 * generated id and are sent with `upsert`, so replaying is idempotent.
 */

type QueuedOp = {
  id: string;
  table: string;
  row: Record<string, unknown>;
  at: number;
};

const KEY = "gymbattle.queue.v1";
const listeners = new Set<(pending: number) => void>();

function read(): QueuedOp[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as QueuedOp[];
  } catch {
    return [];
  }
}

function write(ops: QueuedOp[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(ops));
  listeners.forEach((l) => l(ops.length));
}

export function pendingCount() {
  return read().length;
}

export function subscribePending(cb: (pending: number) => void) {
  listeners.add(cb);
  cb(read().length);
  return () => listeners.delete(cb);
}

export function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Upsert a row, queueing it locally when the network is unavailable. */
export async function persist(table: string, row: Record<string, unknown>) {
  const op: QueuedOp = { id: String(row["id"] ?? newId()), table, row, at: Date.now() };
  const online = typeof navigator === "undefined" ? true : navigator.onLine;
  if (online) {
    const { error } = await supabase.from(table as never).upsert(row as never);
    if (!error) return { queued: false as const };
  }
  const ops = read().filter((o) => !(o.table === table && o.id === op.id));
  ops.push(op);
  write(ops);
  return { queued: true as const };
}

let flushing = false;

export async function flushQueue() {
  if (flushing) return 0;
  const ops = read();
  if (ops.length === 0) return 0;
  if (typeof navigator !== "undefined" && !navigator.onLine) return ops.length;
  flushing = true;
  const remaining: QueuedOp[] = [];
  try {
    for (const op of ops) {
      const { error } = await supabase.from(op.table as never).upsert(op.row as never);
      if (error) remaining.push(op);
    }
  } finally {
    flushing = false;
    write(remaining);
  }
  return remaining.length;
}

export function startSyncLoop() {
  if (typeof window === "undefined") return () => {};
  const run = () => {
    void flushQueue();
  };
  window.addEventListener("online", run);
  const timer = window.setInterval(run, 20000);
  run();
  return () => {
    window.removeEventListener("online", run);
    window.clearInterval(timer);
  };
}
