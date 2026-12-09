import { z } from "zod";

/** Esquema de validación para el formulario de Perfil. */
export const profileFormSchema = z.object({
  display_name: z
    .string()
    .min(1, "El nombre es obligatorio")
    .max(100, "El nombre es demasiado largo"),
  weight_kg: z
    .string()
    .optional()
    .transform((val) => (val === "" || val === null ? null : Number(val))),
  height_cm: z
    .string()
    .optional()
    .transform((val) => (val === "" || val === null ? null : Number(val))),
  goal: z.string().min(1, "Selecciona un objetivo"),
  experience: z.string().min(1, "Selecciona un nivel de experiencia"),
  equipment: z.array(z.string()).default([]),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

/** Esquema de validación para una serie de ejercicio registrada. */
export const workoutSetSchema = z.object({
  weight: z.number().nonnegative("El peso no puede ser negativo"),
  reps: z.number().int().nonnegative("Las repeticiones no pueden ser negativas"),
  rir: z.number().int().min(0).max(10).optional().nullable(),
  rpe: z.number().min(1).max(10).optional().nullable(),
  completed: z.boolean(),
  to_failure: z.boolean().optional(),
});

export type WorkoutSetValues = z.infer<typeof workoutSetSchema>;

/** Esquema de validación para guardar una rutina de entrenamiento. */
export const routineSchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio").max(100, "El nombre es demasiado largo"),
  exercises: z
    .array(
      z.object({
        exercise_id: z.string().uuid().optional().nullable(),
        exercise_name: z.string().min(1, "El nombre del ejercicio es obligatorio"),
        target_sets: z.number().int().min(1).max(50),
        target_reps: z.string().min(1),
        rest_seconds: z.number().int().min(0).max(3600),
      }),
    )
    .min(1, "Añade al menos un ejercicio a la rutina"),
});

export type RoutineValues = z.infer<typeof routineSchema>;
