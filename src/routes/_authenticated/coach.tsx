import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Chip, GlassCard, SectionTitle } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { generateRoutine } from "@/lib/coach.functions";
import { generateLocalRoutine } from "@/lib/coach-local";

export const Route = createFileRoute("/_authenticated/coach")({
  head: () => ({
    meta: [
      { title: "Entrenador IA — GYM BATTLE" },
      { name: "description", content: "Rutinas y progresiones creadas con tus datos reales." },
      { property: "og:title", content: "Entrenador IA — GYM BATTLE" },
      { property: "og:description", content: "Tu entrenador personal basado en tus registros." },
    ],
  }),
  component: CoachPage,
});

const FOCUS = ["Cuerpo completo", "Torso/Pierna", "Push Pull Piernas", "Fuerza", "Hipertrofia"];

function CoachPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const run = useServerFn(generateRoutine);
  const [focus, setFocus] = useState(FOCUS[1]!);
  const [days, setDays] = useState(4);
  const [minutes, setMinutes] = useState(60);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    name: string;
    summary: string;
    exercises: Array<{
      exercise_name: string;
      target_sets: number;
      target_reps: string;
      reason: string;
    }>;
  } | null>(null);

  async function generate() {
    setLoading(true);
    try {
      let routine: {
        name: string;
        summary: string;
        exercises: Array<{
          exercise_name: string;
          target_sets: number;
          target_reps: string;
          reason: string;
        }>;
      };
      try {
        routine = await run({ data: { focus, days, minutes } });
      } catch {
        // Sin servidor (hosting estático) u offline: generador local.
        routine = await generateLocalRoutine({ focus, days, minutes });
        toast.info("Rutina creada en modo local", {
          description: "Se ha diseñado con tu catálogo de ejercicios y tus datos.",
        });
      }
      setResult(routine);
      void qc.invalidateQueries({ queryKey: ["routines"] });
      toast.success("Rutina creada", { description: routine.name });
    } catch (e) {
      toast.error("No se pudo generar", { description: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 safe-top">
      <header className="animate-rise py-5">
        <h1 className="font-display text-2xl font-bold">Entrenador IA</h1>
        <p className="text-sm text-muted-foreground">
          Analiza tus récords y series reales para diseñar tu próxima rutina.
        </p>
      </header>

      <SectionTitle>Enfoque</SectionTitle>
      <div className="-mx-1 flex flex-wrap gap-2 px-1">
        {FOCUS.map((f) => (
          <Chip key={f} active={focus === f} onClick={() => setFocus(f)}>
            {f}
          </Chip>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <GlassCard className="p-4">
          <p className="text-[0.62rem] font-semibold uppercase tracking-widest text-muted-foreground">
            Días/semana
          </p>
          <div className="mt-2 flex gap-1.5">
            {[2, 3, 4, 5, 6].map((d) => (
              <Chip key={d} active={days === d} onClick={() => setDays(d)}>
                {d}
              </Chip>
            ))}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-[0.62rem] font-semibold uppercase tracking-widest text-muted-foreground">
            Minutos
          </p>
          <div className="mt-2 flex gap-1.5">
            {[45, 60, 90].map((m) => (
              <Chip key={m} active={minutes === m} onClick={() => setMinutes(m)}>
                {m}
              </Chip>
            ))}
          </div>
        </GlassCard>
      </div>

      <Button
        className="mt-5 h-14 w-full rounded-3xl text-base font-extrabold uppercase tracking-wider"
        disabled={loading}
        onClick={generate}
      >
        <Sparkles className="size-5" />
        {loading ? "Analizando tus datos…" : "Generar rutina"}
      </Button>

      {result ? (
        <section className="mt-6">
          <SectionTitle>{result.name}</SectionTitle>
          <GlassCard glow="primary" className="p-4">
            <p className="text-sm text-muted-foreground">{result.summary}</p>
          </GlassCard>
          <div className="mt-3 space-y-2">
            {result.exercises.map((e) => (
              <GlassCard key={e.exercise_name} className="p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{e.exercise_name}</p>
                  <p className="numeric text-sm font-bold text-primary">
                    {e.target_sets} × {e.target_reps}
                  </p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{e.reason}</p>
              </GlassCard>
            ))}
          </div>
          <Button
            className="mt-4 h-12 w-full rounded-2xl"
            onClick={() => navigate({ to: "/entrenar" })}
          >
            Ver en mis rutinas
          </Button>
        </section>
      ) : null}
    </main>
  );
}
