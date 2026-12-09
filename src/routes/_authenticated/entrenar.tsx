import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dumbbell, Plus, Sparkles, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { EmptyState, GlassCard, SectionTitle } from "@/components/glass";
import { ExercisePicker, type PickedExercise } from "@/components/ExercisePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getRoutines } from "@/lib/data";
import { newId } from "@/lib/offline";
import { routineSchema } from "@/lib/validations";
import { makeSet, useLiveSession, type LiveExercise } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/entrenar")({
  head: () => ({
    meta: [
      { title: "Entrenar — GYM BATTLE" },
      {
        name: "description",
        content: "Elige una rutina o empieza un entrenamiento libre y registra series, RIR y RPE.",
      },
      { property: "og:title", content: "Entrenar — GYM BATTLE" },
      { property: "og:description", content: "Rutinas, entrenamiento libre y registro de series." },
    ],
  }),
  component: TrainPage,
});

type RoutineExercise = {
  exercise_id: string | null;
  exercise_name: string;
  target_sets: number | null;
  target_reps: string | null;
  target_weight: number | null;
  rest_seconds: number | null;
  position: number;
};

function TrainPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { session, setSession } = useLiveSession();
  const [builderOpen, setBuilderOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<PickedExercise[]>([]);

  const { data: routines, isLoading } = useQuery({
    queryKey: ["routines"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      return getRoutines(auth.user!.id);
    },
  });

  function start(exercises: LiveExercise[], sessionName: string, routineId: string | null) {
    if (
      session &&
      !window.confirm("Ya tienes un entrenamiento en curso. ¿Descartarlo y empezar otro?")
    )
      return;
    setSession({
      id: newId(),
      name: sessionName,
      routine_id: routineId,
      started_at: new Date().toISOString(),
      exercises,
    });
    void navigate({ to: "/sesion" });
  }

  function startFromRoutine(routine: {
    id: string;
    name: string;
    routine_exercises: RoutineExercise[] | null;
  }) {
    const exercises = [...(routine.routine_exercises ?? [])]
      .sort((a, b) => a.position - b.position)
      .map<LiveExercise>((re) => {
        const targetSets = re.target_sets ?? 3;
        return {
          key: newId(),
          exercise_id: re.exercise_id,
          exercise_name: re.exercise_name,
          muscle: null,
          target_sets: targetSets,
          target_reps: re.target_reps ?? "8-12",
          target_weight: re.target_weight,
          rest_seconds: re.rest_seconds ?? 120,
          sets: Array.from({ length: targetSets }, (_, i) => makeSet(i + 1)),
        };
      });
    start(exercises, routine.name, routine.id);
  }

  function startEmpty() {
    start([], "Entrenamiento libre", null);
  }

  async function saveRoutine() {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user!.id;
    const title = name.trim() || "Nueva rutina";
    const parsed = routineSchema.safeParse({
      name: title,
      exercises: draft.map((d) => ({
        exercise_id: d.id ?? null,
        exercise_name: d.name,
        target_sets: 4,
        target_reps: "8-12",
        rest_seconds: 120,
      })),
    });
    if (!parsed.success) {
      toast.error("Revisa los datos de la rutina");
      return;
    }
    const routineId = newId();
    await supabase
      .from("routines")
      .insert({ id: routineId, user_id: userId, name: title, source: "manual" });
    await supabase.from("routine_exercises").insert(
      parsed.data.exercises.map((d, i) => ({
        routine_id: routineId,
        exercise_id: d.exercise_id ?? null,
        exercise_name: d.exercise_name,
        user_id: userId,
        target_sets: d.target_sets,
        target_reps: d.target_reps,
        rest_seconds: d.rest_seconds,
        position: i,
      })),
    );
    setDraft([]);
    setName("");
    setBuilderOpen(false);
    void qc.invalidateQueries({ queryKey: ["routines"] });
  }

  async function removeRoutine(id: string) {
    if (!window.confirm("¿Eliminar esta rutina?")) return;
    await supabase.from("routines").delete().eq("id", id);
    void qc.invalidateQueries({ queryKey: ["routines"] });
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 safe-top">
      <header className="animate-rise py-5">
        <h1 className="font-display text-2xl font-bold">Entrenar</h1>
        <p className="text-sm text-muted-foreground">Elige rutina o entrena libre.</p>
      </header>

      <Button
        onClick={startEmpty}
        size="lg"
        className="h-14 w-full rounded-3xl text-base font-extrabold uppercase tracking-wider"
      >
        <Dumbbell className="size-5" />
        Entrenamiento libre
      </Button>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          className="h-12 rounded-2xl"
          onClick={() => setBuilderOpen(true)}
        >
          <Plus className="size-4" />
          Crear rutina
        </Button>
        <Button
          variant="secondary"
          className="h-12 rounded-2xl"
          onClick={() => navigate({ to: "/coach" })}
        >
          <Sparkles className="size-4" />
          Rutina IA
        </Button>
      </div>

      <section className="mt-7">
        <SectionTitle>Mis rutinas</SectionTitle>
        <div className="space-y-2.5">
          {(routines ?? []).map((r) => (
            <GlassCard key={r.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display font-bold">{r.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {r.routine_exercises?.length ?? 0} ejercicios
                    {r.source === "ai" ? " · IA" : ""}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground/80">
                    {[...(r.routine_exercises ?? [])]
                      .sort((a, b) => a.position - b.position)
                      .map((e) => e.exercise_name)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Button size="sm" onClick={() => startFromRoutine(r as never)}>
                    Empezar
                  </Button>
                  <button
                    type="button"
                    onClick={() => removeRoutine(r.id)}
                    className="text-muted-foreground transition-colors hover:text-destructive"
                    aria-label={`Eliminar ${r.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
          {!isLoading && (routines ?? []).length === 0 ? (
            <EmptyState
              icon={<Dumbbell className="size-7" />}
              title="Sin rutinas todavía"
              description="Crea una a mano o pídele a tu entrenador IA que la diseñe con tus datos."
              action={
                <Button onClick={() => navigate({ to: "/coach" })}>
                  <Sparkles className="size-4" />
                  Generar con IA
                </Button>
              }
            />
          ) : null}
        </div>
      </section>

      <Sheet open={builderOpen} onOpenChange={setBuilderOpen}>
        <SheetContent side="bottom" className="glass-strong h-[85dvh] rounded-t-3xl border-border">
          <SheetHeader>
            <SheetTitle className="font-display">Nueva rutina</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-6">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre (ej. Push A)"
              className="h-11 rounded-2xl"
            />
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
              {draft.map((d, i) => (
                <GlassCard key={`${d.name}-${i}`} className="flex items-center justify-between p-3">
                  <div>
                    <p className="text-sm font-semibold">{d.name}</p>
                    <p className="text-xs text-muted-foreground">4 × 8-12 · {d.muscle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft(draft.filter((_, idx) => idx !== i))}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Quitar ${d.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </GlassCard>
              ))}
              {draft.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Añade ejercicios a la rutina.
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                className="h-12 rounded-2xl"
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="size-4" />
                Ejercicio
              </Button>
              <Button
                className="h-12 rounded-2xl"
                disabled={draft.length === 0}
                onClick={saveRoutine}
              >
                Guardar
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent side="bottom" className="glass-strong h-[85dvh] rounded-t-3xl border-border">
          <SheetHeader>
            <SheetTitle className="font-display">Añadir ejercicio</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-6">
            <ExercisePicker
              selected={draft.map((d) => d.name)}
              onPick={(e) => {
                setDraft((prev) => [...prev, e]);
                setPickerOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
