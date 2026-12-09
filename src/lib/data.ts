import { supabase } from "@/integrations/supabase/client";
import { estimate1RM } from "./gym";
import { newId, persist } from "./offline";
import type { LiveSession } from "./session";

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  birth_date: string | null;
  sex: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  goal: string | null;
  experience: string | null;
  days_per_week: number | null;
  session_minutes: number | null;
  equipment: string[];
  avoid_exercises: string[];
  priority_muscles: string[];
  xp: number;
  streak_days: number;
  last_workout_date: string | null;
};

export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function getGymBro(userId: string) {
  const { data, error } = await supabase
    .from("friendships")
    .select("*")
    .eq("status", "accepted")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const broId = data.requester_id === userId ? data.addressee_id : data.requester_id;
  const profile = await getProfile(broId);
  return profile;
}

export async function getExercises() {
  const { data, error } = await supabase.from("exercises").select("*").order("name");
  if (error) throw error;
  return data;
}

export async function getRoutines(userId: string) {
  const { data, error } = await supabase
    .from("routines")
    .select("*, routine_exercises(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getRecords(userId: string) {
  const { data, error } = await supabase
    .from("personal_records")
    .select("*")
    .eq("user_id", userId)
    .order("achieved_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getWorkouts(userId: string, sinceIso?: string) {
  let q = supabase
    .from("workouts")
    .select("*")
    .eq("user_id", userId)
    .not("finished_at", "is", null)
    .order("started_at", { ascending: false });
  if (sinceIso) q = q.gte("started_at", sinceIso);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function getSets(userId: string, sinceIso?: string) {
  let q = supabase
    .from("workout_sets")
    .select("*")
    .eq("user_id", userId)
    .eq("completed", true)
    .order("performed_at", { ascending: false });
  if (sinceIso) q = q.gte("performed_at", sinceIso);
  const { data, error } = await q.limit(4000);
  if (error) throw error;
  return data;
}

export async function getLastPerformance(userId: string, exerciseName: string) {
  const { data } = await supabase
    .from("workout_sets")
    .select("weight, reps, performed_at")
    .eq("user_id", userId)
    .eq("exercise_name", exerciseName)
    .eq("completed", true)
    .order("performed_at", { ascending: false })
    .limit(6);
  return data ?? [];
}

export async function addXp(userId: string, amount: number, reason: string) {
  await supabase.from("xp_events").insert({ user_id: userId, amount, reason });
  const { data } = await supabase.from("profiles").select("xp").eq("id", userId).maybeSingle();
  const next = (data?.xp ?? 0) + amount;
  await supabase.from("profiles").update({ xp: next }).eq("id", userId);
  return next;
}

export async function notify(userId: string, kind: string, title: string, body?: string) {
  await supabase.from("notifications").insert({ user_id: userId, kind, title, body: body ?? null });
}

export type PrResult = {
  exercise_name: string;
  weight: number;
  reps: number;
  previous_weight: number | null;
  previous_reps: number | null;
};

/**
 * Persists a finished session (workout + every set), detects new personal
 * records and awards XP. Works offline: rows are queued and replayed later.
 */
export async function finishWorkout(userId: string, session: LiveSession) {
  const completedSets = session.exercises.flatMap((ex) =>
    ex.sets.filter((s) => s.completed && s.reps > 0).map((s) => ({ ...s, exercise: ex })),
  );

  const volume = completedSets.reduce((t, s) => t + s.weight * s.reps, 0);
  const finishedAt = new Date();
  const duration = Math.max(
    1,
    Math.round((finishedAt.getTime() - new Date(session.started_at).getTime()) / 1000),
  );

  await persist("workouts", {
    id: session.id,
    user_id: userId,
    routine_id: session.routine_id,
    name: session.name,
    started_at: session.started_at,
    finished_at: finishedAt.toISOString(),
    duration_seconds: duration,
    total_volume: volume,
  });

  for (const s of completedSets) {
    await persist("workout_sets", {
      id: s.id,
      workout_id: session.id,
      user_id: userId,
      exercise_id: s.exercise.exercise_id,
      exercise_name: s.exercise.exercise_name,
      muscle: s.exercise.muscle,
      set_index: s.set_index,
      weight: s.weight,
      reps: s.reps,
      rir: s.rir,
      rpe: s.rpe,
      to_failure: s.to_failure,
      rest_seconds: s.exercise.rest_seconds,
      notes: s.notes,
      completed: true,
      performed_at: s.performed_at,
    });
  }

  const prs = await detectRecords(userId, completedSets);

  const online = typeof navigator === "undefined" ? true : navigator.onLine;
  if (online) {
    let xp = 40 + Math.min(60, Math.round(volume / 200)) + prs.length * 120;
    const streak = await bumpStreak(userId);
    if (streak.increased) xp += 15;
    await addXp(userId, xp, "Entrenamiento completado");
    for (const pr of prs) {
      await notify(
        userId,
        "pr",
        `Nuevo PR — ${pr.exercise_name}`,
        `${pr.weight} kg × ${pr.reps} repeticiones`,
      );
    }
    return { volume, duration, prs, xp, streak: streak.value };
  }

  return { volume, duration, prs, xp: 0, streak: null };
}

async function detectRecords(
  userId: string,
  sets: Array<{ weight: number; reps: number; exercise: { exercise_name: string } }>,
) {
  const online = typeof navigator === "undefined" ? true : navigator.onLine;
  if (!online) return [];
  const best = new Map<string, { weight: number; reps: number }>();
  for (const s of sets) {
    const key = s.exercise.exercise_name;
    const current = best.get(key);
    if (!current || estimate1RM(s.weight, s.reps) > estimate1RM(current.weight, current.reps)) {
      best.set(key, { weight: s.weight, reps: s.reps });
    }
  }
  const results: PrResult[] = [];
  for (const [name, attempt] of best) {
    if (attempt.weight <= 0 || attempt.reps <= 0) continue;
    const { data: existing } = await supabase
      .from("personal_records")
      .select("*")
      .eq("user_id", userId)
      .eq("exercise_name", name)
      .maybeSingle();
    const attemptScore = estimate1RM(attempt.weight, attempt.reps);
    if (existing && estimate1RM(existing.weight, existing.reps) >= attemptScore) continue;
    await supabase.from("personal_records").upsert(
      {
        id: existing?.id ?? newId(),
        user_id: userId,
        exercise_name: name,
        weight: attempt.weight,
        reps: attempt.reps,
        estimated_1rm: attemptScore,
        previous_weight: existing?.weight ?? null,
        previous_reps: existing?.reps ?? null,
        achieved_at: new Date().toISOString(),
      },
      { onConflict: "user_id,exercise_name" },
    );
    results.push({
      exercise_name: name,
      weight: attempt.weight,
      reps: attempt.reps,
      previous_weight: existing?.weight ?? null,
      previous_reps: existing?.reps ?? null,
    });
  }
  return results;
}

async function bumpStreak(userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("streak_days, last_workout_date")
    .eq("id", userId)
    .maybeSingle();
  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const last = data?.last_workout_date ?? null;
  if (last === todayIso) return { value: data?.streak_days ?? 1, increased: false };
  const yesterday = new Date(today.getTime() - 86400000).toISOString().slice(0, 10);
  const value = last === yesterday ? (data?.streak_days ?? 0) + 1 : 1;
  await supabase
    .from("profiles")
    .update({ streak_days: value, last_workout_date: todayIso })
    .eq("id", userId);
  return { value, increased: true };
}
