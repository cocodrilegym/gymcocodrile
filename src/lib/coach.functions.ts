import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type RoutineExercise = {
  exercise_name: string;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
  reason: string;
};

/**
 * Generates a training routine with Lovable AI using the athlete's real
 * profile, recent volume and personal records.
 */
export const generateRoutine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { focus: string; days: number; minutes: number }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("Falta la clave del entrenador IA");

    const [{ data: profile }, { data: records }, { data: sets }, { data: exercises }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase
          .from("personal_records")
          .select("exercise_name, weight, reps")
          .eq("user_id", userId),
        supabase
          .from("workout_sets")
          .select("exercise_name, muscle, weight, reps, rir")
          .eq("user_id", userId)
          .order("performed_at", { ascending: false })
          .limit(120),
        supabase.from("exercises").select("name, muscle, equipment"),
      ]);

    const prompt = [
      `Atleta: ${profile?.display_name ?? "usuario"}.`,
      `Objetivo: ${profile?.goal ?? "ganar músculo"}. Experiencia: ${profile?.experience ?? "intermedio"}.`,
      `Días por semana: ${data.days}. Duración por sesión: ${data.minutes} minutos. Enfoque: ${data.focus}.`,
      `Material disponible: ${(profile?.equipment ?? ["Gimnasio completo"]).join(", ")}.`,
      `Evitar: ${(profile?.avoid_exercises ?? []).join(", ") || "nada"}.`,
      `Récords actuales: ${
        (records ?? []).map((r) => `${r.exercise_name} ${r.weight}kg×${r.reps}`).join("; ") ||
        "sin datos"
      }.`,
      `Últimas series registradas: ${
        (sets ?? [])
          .slice(0, 40)
          .map((s) => `${s.exercise_name} ${s.weight}×${s.reps} RIR${s.rir ?? "-"}`)
          .join("; ") || "sin datos"
      }.`,
      `Usa exclusivamente ejercicios de esta lista: ${(exercises ?? [])
        .map((e) => e.name)
        .join(", ")}.`,
    ].join("\n");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-3.5-flash",
        messages: [
          {
            role: "system",
            content:
              "Eres un entrenador de fuerza e hipertrofia. Diseñas rutinas seguras y progresivas en español, basadas en los datos reales del atleta. Responde solo con la herramienta.",
          },
          { role: "user", content: prompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "crear_rutina",
              description: "Devuelve una rutina de entrenamiento",
              parameters: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  summary: { type: "string" },
                  exercises: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        exercise_name: { type: "string" },
                        target_sets: { type: "number" },
                        target_reps: { type: "string" },
                        rest_seconds: { type: "number" },
                        reason: { type: "string" },
                      },
                      required: [
                        "exercise_name",
                        "target_sets",
                        "target_reps",
                        "rest_seconds",
                        "reason",
                      ],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["name", "summary", "exercises"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "crear_rutina" } },
      }),
    });

    if (res.status === 429) throw new Error("Demasiadas peticiones a la IA, prueba en un minuto");
    if (res.status === 402) throw new Error("Se agotaron los créditos de IA del proyecto");
    if (!res.ok) throw new Error(`La IA respondió ${res.status}`);

    const json = (await res.json()) as {
      choices: Array<{ message: { tool_calls?: Array<{ function: { arguments: string } }> } }>;
    };
    const args = json.choices?.[0]?.message?.tool_calls?.[0]?.function.arguments;
    if (!args) throw new Error("La IA no devolvió una rutina");
    const parsed = JSON.parse(args) as {
      name: string;
      summary: string;
      exercises: RoutineExercise[];
    };

    const { data: routine, error } = await supabase
      .from("routines")
      .insert({
        user_id: userId,
        name: parsed.name,
        notes: parsed.summary,
        source: "ai",
      })
      .select("id")
      .single();
    if (error) throw error;

    await supabase.from("routine_exercises").insert(
      parsed.exercises.map((e, i) => ({
        routine_id: routine.id,
        user_id: userId,
        exercise_name: e.exercise_name,
        target_sets: Math.round(e.target_sets),
        target_reps: e.target_reps,
        rest_seconds: Math.round(e.rest_seconds),
        reason: e.reason,
        position: i,
      })),
    );

    return { id: routine.id, ...parsed };
  });
