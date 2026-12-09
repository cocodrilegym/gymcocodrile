import { useCallback, useEffect, useState } from "react";
import { newId } from "./offline";

export type LiveSet = {
  id: string;
  set_index: number;
  weight: number;
  reps: number;
  rir: number | null;
  rpe: number | null;
  to_failure: boolean;
  rest_seconds: number | null;
  notes: string | null;
  completed: boolean;
  performed_at: string;
};

export type LiveExercise = {
  key: string;
  exercise_id: string | null;
  exercise_name: string;
  muscle: string | null;
  target_sets: number;
  target_reps: string;
  target_weight: number | null;
  rest_seconds: number;
  sets: LiveSet[];
};

export type LiveSession = {
  id: string;
  name: string;
  routine_id: string | null;
  started_at: string;
  exercises: LiveExercise[];
};

const KEY = "gymbattle.session.v1";
const listeners = new Set<() => void>();

export function readSession(): LiveSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as LiveSession) : null;
  } catch {
    return null;
  }
}

export function writeSession(session: LiveSession | null) {
  if (typeof window === "undefined") return;
  if (session) window.localStorage.setItem(KEY, JSON.stringify(session));
  else window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function useLiveSession() {
  const [session, setSession] = useState<LiveSession | null>(null);

  useEffect(() => {
    const sync = () => setSession(readSession());
    sync();
    listeners.add(sync);
    window.addEventListener("storage", sync);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((fn: (s: LiveSession) => LiveSession) => {
    const current = readSession();
    if (!current) return;
    writeSession(fn(current));
  }, []);

  return { session, update, setSession: writeSession };
}

export function makeSet(index: number, previous?: LiveSet): LiveSet {
  return {
    id: newId(),
    set_index: index,
    weight: previous?.weight ?? 0,
    reps: previous?.reps ?? 0,
    rir: previous?.rir ?? null,
    rpe: null,
    to_failure: false,
    rest_seconds: null,
    notes: null,
    completed: false,
    performed_at: new Date().toISOString(),
  };
}

export function sessionVolume(session: LiveSession) {
  return session.exercises.reduce(
    (total, ex) =>
      total +
      ex.sets.reduce((t, s) => (s.completed ? t + s.weight * s.reps : t), 0),
    0,
  );
}
