import { supabase } from "@/integrations/supabase/client";

/**
 * Generador de rutinas 100% local (sin servidor ni IA).
 *
 * Se usa como respaldo cuando la app corre en un hosting estático (GitHub
 * Pages), está offline, o el servicio de IA no está disponible. Usa el catálogo
 * real de ejercicios y el perfil del atleta, y guarda la rutina en Supabase
 * directamente desde el cliente (RLS).
 */

export type LocalRoutineExercise = {
  exercise_name: string;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
  reason: string;
};

export type LocalRoutine = {
  id?: string;
  name: string;
  summary: string;
  exercises: LocalRoutineExercise[];
};

type ExerciseRow = { name: string; muscle: string; equipment: string | null };

type ProfileRow = {
  goal?: string | null;
  experience?: string | null;
  equipment?: string[] | null;
  avoid_exercises?: string[] | null;
};

/** Sesiones por enfoque, en orden de rotación semanal. */
const SPLITS: Record<string, string[][]> = {
  "Cuerpo completo": [["Piernas", "Pecho", "Espalda", "Hombros", "Abdomen"]],
  "Torso/Pierna": [
    ["Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps"],
    ["Piernas", "Glúteos", "Abdomen"],
  ],
  "Push Pull Piernas": [
    ["Pecho", "Hombros", "Tríceps"],
    ["Espalda", "Bíceps", "Antebrazo"],
    ["Piernas", "Glúteos", "Abdomen"],
  ],
  Fuerza: [
    ["Piernas", "Pecho"],
    ["Espalda", "Hombros"],
    ["Piernas", "Espalda"],
  ],
  Hipertrofia: [
    ["Pecho", "Espalda", "Hombros"],
    ["Piernas", "Glúteos"],
    ["Bíceps", "Tríceps", "Abdomen"],
  ],
};

const WEEKDAYS = ["Día 1", "Día 2", "Día 3", "Día 4", "Día 5", "Día 6"];

function prescription(focus: string) {
  if (focus === "Fuerza") {
    return { sets: 5, reps: "3-5", rest: 180, reason: "Series pesadas para ganar fuerza máxima." };
  }
  if (focus === "Hipertrofia") {
    return { sets: 4, reps: "8-12", rest: 90, reason: "Volumen moderado en rango de hipertrofia." };
  }
  return { sets: 3, reps: "8-12", rest: 90, reason: "Trabajo equilibrado de fuerza y tamaño." };
}

function pickForMuscle(
  exercises: ExerciseRow[],
  muscle: string,
  used: Set<string>,
  avoid: string[],
) {
  const candidates = exercises.filter(
    (exercise) =>
      exercise.muscle === muscle && !used.has(exercise.name) && !avoid.includes(exercise.name),
  );
  const pool = candidates.length > 0 ? candidates : exercises.filter((e) => !used.has(e.name));
  const chosen = pool[0];
  if (chosen) used.add(chosen.name);
  return chosen ?? null;
}

export async function generateLocalRoutine(input: {
  focus: string;
  days: number;
  minutes: number;
}): Promise<LocalRoutine> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("Necesitas iniciar sesión para guardar la rutina.");

  const [{ data: profileData }, { data: exerciseData }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("exercises").select("name, muscle, equipment").order("muscle"),
  ]);

  const profile = (profileData ?? {}) as ProfileRow;
  const exercises = (exerciseData ?? []) as ExerciseRow[];
  if (exercises.length === 0) throw new Error("Todavía no hay ejercicios disponibles.");

  const sessions = SPLITS[input.focus] ?? SPLITS["Cuerpo completo"]!;
  const rotation = Array.from(
    { length: Math.max(1, input.days) },
    (_, i) => sessions[i % sessions.length]!,
  );
  const session = rotation[0]!;
  const rx = prescription(input.focus);

  // Cuántos ejercicios caben en la sesión según los minutos disponibles.
  const target = Math.min(9, Math.max(4, Math.round(input.minutes / 8)));
  const avoid = profile.avoid_exercises ?? [];
  const used = new Set<string>();
  const picked: LocalRoutineExercise[] = [];

  for (const muscle of session) {
    const exercise = pickForMuscle(exercises, muscle, used, avoid);
    if (!exercise) continue;
    picked.push({
      exercise_name: exercise.name,
      target_sets: rx.sets,
      target_reps: rx.reps,
      rest_seconds: rx.rest,
      reason: `${rx.reason} Enfocado en ${muscle.toLowerCase()}.`,
    });
    // Los músculos grandes reciben un segundo ejercicio.
    if (["Piernas", "Espalda", "Pecho"].includes(muscle) && picked.length < target) {
      const second = pickForMuscle(exercises, muscle, used, avoid);
      if (second) {
        picked.push({
          exercise_name: second.name,
          target_sets: rx.sets,
          target_reps: rx.reps,
          rest_seconds: rx.rest,
          reason: `Segundo estímulo de ${muscle.toLowerCase()} para completar el volumen.`,
        });
      }
    }
    if (picked.length >= target) break;
  }

  if (picked.length === 0) throw new Error("No se pudo construir la rutina con tu material.");

  const goal = profile.goal ?? "ganar músculo";
  const name = `${input.focus} · ${session.join(" + ")}`;
  const summary =
    `${input.days} días/semana · ${input.minutes} min por sesión · objetivo: ${goal}. ` +
    `Hoy: ${session.join(", ")}. Rotación semanal: ` +
    rotation
      .map((muscles, i) => `${WEEKDAYS[i] ?? `Día ${i + 1}`} ${muscles.join("/")}`)
      .join(" · ") +
    ".";

  const { data: routine, error: routineError } = await supabase
    .from("routines")
    .insert({
      user_id: userId,
      name,
      notes: summary,
      source: "auto",
    })
    .select("id")
    .single();
  if (routineError) throw routineError;

  const { error: itemsError } = await supabase.from("routine_exercises").insert(
    picked.map((exercise, index) => ({
      routine_id: routine.id,
      user_id: userId,
      exercise_name: exercise.exercise_name,
      target_sets: exercise.target_sets,
      target_reps: exercise.target_reps,
      rest_seconds: exercise.rest_seconds,
      reason: exercise.reason,
      position: index,
    })),
  );
  if (itemsError) throw itemsError;

  return { id: routine.id, name, summary, exercises: picked };
}
