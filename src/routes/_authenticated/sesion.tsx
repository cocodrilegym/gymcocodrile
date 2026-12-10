import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Minus, Plus, Timer, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass";
import { ExercisePicker } from "@/components/ExercisePicker";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { finishWorkout, getLastPerformance } from "@/lib/data";
import { fmtDuration, fmtVolume } from "@/lib/gym";
import { newId } from "@/lib/offline";
import { haptic, keepScreenAwake, shareContent } from "@/lib/platform";
import { makeSet, sessionVolume, useLiveSession, type LiveExercise } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/sesion")({
  head: () => ({
    meta: [
      { title: "Sesión en curso — GYM BATTLE" },
      { name: "description", content: "Registra series, repeticiones, RIR y RPE en tiempo real." },
      { property: "og:title", content: "Sesión en curso — GYM BATTLE" },
      { property: "og:description", content: "Cronómetro, descansos y registro de series." },
    ],
  }),
  component: SessionPage,
});

function SessionPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { session, update, setSession } = useLiveSession();
  const [now, setNow] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (session && open === null && session.exercises[0]) setOpen(session.exercises[0].key);
  }, [session, open]);

  // La pantalla no se apaga mientras hay una sesión activa.
  useEffect(() => {
    if (!session) return;
    return keepScreenAwake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.started_at]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const entries: Record<string, string> = {};
      for (const ex of session.exercises) {
        if (history[ex.exercise_name]) continue;
        const rows = await getLastPerformance(auth.user!.id, ex.exercise_name);
        if (rows.length > 0) {
          entries[ex.exercise_name] = rows
            .slice(0, 3)
            .map((r) => `${r.weight}×${r.reps}`)
            .join("  ");
        }
      }
      if (!cancelled && Object.keys(entries).length > 0) {
        setHistory((prev) => ({ ...prev, ...entries }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.exercises.length]);

  const elapsed = session
    ? Math.max(0, Math.floor((now - new Date(session.started_at).getTime()) / 1000))
    : 0;
  const restLeft = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;

  useEffect(() => {
    if (rest && restLeft === 0) {
      setRest(null);
      toast("Descanso terminado", { description: "A por la siguiente serie." });
      if (typeof navigator !== "undefined" && "vibrate" in navigator)
        navigator.vibrate?.([120, 60, 120]);
    }
  }, [rest, restLeft]);

  const volume = useMemo(() => (session ? sessionVolume(session) : 0), [session]);
  const doneSets = session
    ? session.exercises.reduce((t, e) => t + e.sets.filter((s) => s.completed).length, 0)
    : 0;

  if (!session) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="font-display text-lg font-bold">No hay sesión activa</p>
        <Button onClick={() => navigate({ to: "/entrenar" })}>Ir a entrenar</Button>
      </main>
    );
  }

  function patchSet(
    exKey: string,
    setId: string,
    patch: Partial<{
      weight: number;
      reps: number;
      rir: number | null;
      rpe: number | null;
      completed: boolean;
      to_failure: boolean;
    }>,
  ) {
    update((s) => ({
      ...s,
      exercises: s.exercises.map((ex) =>
        ex.key !== exKey
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((set) =>
                set.id !== setId
                  ? set
                  : { ...set, ...patch, performed_at: new Date().toISOString() },
              ),
            },
      ),
    }));
  }

  function toggleComplete(ex: LiveExercise, setId: string) {
    const target = ex.sets.find((s) => s.id === setId);
    if (!target) return;
    const next = !target.completed;
    if (next && (target.reps <= 0 || target.weight < 0)) {
      toast.error("Añade las repeticiones antes de marcar la serie");
      return;
    }
    patchSet(ex.key, setId, { completed: next });
    if (next) {
      setRest({ endsAt: Date.now() + ex.rest_seconds * 1000, total: ex.rest_seconds });
      void haptic("medium");
    }
  }

  function addSet(ex: LiveExercise) {
    update((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.key !== ex.key
          ? e
          : { ...e, sets: [...e.sets, makeSet(e.sets.length + 1, e.sets[e.sets.length - 1])] },
      ),
    }));
  }

  function removeSet(ex: LiveExercise, setId: string) {
    update((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.key !== ex.key
          ? e
          : {
              ...e,
              sets: e.sets
                .filter((x) => x.id !== setId)
                .map((x, i) => ({ ...x, set_index: i + 1 })),
            },
      ),
    }));
  }

  function removeExercise(key: string) {
    update((s) => ({ ...s, exercises: s.exercises.filter((e) => e.key !== key) }));
  }

  async function finish() {
    if (doneSets === 0) {
      toast.error("Completa al menos una serie");
      return;
    }
    setSaving(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const result = await finishWorkout(auth.user!.id, session!);
      setSession(null);
      void qc.invalidateQueries();
      toast.success("Entrenamiento guardado", {
        description:
          `${fmtVolume(result.volume)} de volumen` +
          (result.prs.length > 0 ? ` · ${result.prs.length} PR nuevo(s)` : "") +
          (result.xp > 0 ? ` · +${result.xp} XP` : " · se sincronizará al volver la conexión"),
      });
      void navigate({ to: "/inicio" });
      void shareContent({
        title: "GYM BATTLE",
        text:
          `He entrenado ${session!.name}: ${fmtVolume(result.volume)} de volumen` +
          (result.prs.length > 0 ? ` y ${result.prs.length} PR nuevo(s)` : "") +
          ". ¿Me alcanzas?",
      });
    } catch (e) {
      toast.error("No se pudo guardar", { description: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (!window.confirm("¿Descartar este entrenamiento? Se perderán las series registradas."))
      return;
    setSession(null);
    void navigate({ to: "/entrenar" });
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-8 safe-top">
      <header className="glass-strong animate-rise sticky top-2 z-30 mt-3 rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-primary">
              En curso
            </p>
            <h1 className="font-display text-lg font-bold">{session.name}</h1>
          </div>
          <p className="numeric text-3xl font-extrabold tabular-nums">{fmtDuration(elapsed)}</p>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>{doneSets} series</span>
          <span className="numeric font-semibold text-accent">{fmtVolume(volume)}</span>
          <span>{session.exercises.length} ejercicios</span>
        </div>
        {rest ? (
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-primary">
                <Timer className="size-3.5" /> Descanso
              </span>
              <span className="numeric font-bold">{fmtDuration(restLeft)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted/50">
              <div
                className="h-full rounded-full bg-primary transition-all duration-1000 ease-linear"
                style={{ width: `${(restLeft / rest.total) * 100}%` }}
              />
            </div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="text-xs font-semibold text-muted-foreground"
                onClick={() => setRest({ ...rest, endsAt: rest.endsAt + 30000 })}
              >
                +30 s
              </button>
              <button
                type="button"
                className="text-xs font-semibold text-muted-foreground"
                onClick={() => setRest(null)}
              >
                Saltar
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <div className="mt-4 space-y-3">
        {session.exercises.map((ex) => {
          const expanded = open === ex.key;
          const done = ex.sets.filter((s) => s.completed).length;
          return (
            <GlassCard key={ex.key} className="overflow-hidden">
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : ex.key)}
                className="flex w-full items-center gap-3 p-4 text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-bold">{ex.exercise_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {done}/{ex.sets.length} series · descanso {ex.rest_seconds}s
                    {history[ex.exercise_name] ? ` · anterior ${history[ex.exercise_name]}` : ""}
                  </p>
                </div>
                <ChevronDown
                  className={`size-4 shrink-0 text-muted-foreground transition-transform ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>

              {expanded ? (
                <div className="px-3 pb-4">
                  <div className="grid grid-cols-[1.6rem_1fr_1fr_1fr_2rem] items-center gap-2 px-1 pb-2 text-[0.6rem] font-bold uppercase tracking-wider text-muted-foreground">
                    <span>#</span>
                    <span>Kg</span>
                    <span>Reps</span>
                    <span>RIR</span>
                    <span />
                  </div>
                  <div className="space-y-2">
                    {ex.sets.map((s) => (
                      <div
                        key={s.id}
                        className={`grid grid-cols-[1.6rem_1fr_1fr_1fr_2rem] items-center gap-2 rounded-2xl px-1 py-1 transition-colors ${
                          s.completed ? "bg-primary/10" : ""
                        }`}
                      >
                        <span className="numeric text-center text-xs font-bold text-muted-foreground">
                          {s.set_index}
                        </span>
                        <NumberField
                          value={s.weight}
                          step={2.5}
                          onChange={(v) => patchSet(ex.key, s.id, { weight: v })}
                        />
                        <NumberField
                          value={s.reps}
                          step={1}
                          onChange={(v) => patchSet(ex.key, s.id, { reps: Math.round(v) })}
                        />
                        <NumberField
                          value={s.rir ?? 2}
                          step={1}
                          max={6}
                          onChange={(v) =>
                            patchSet(ex.key, s.id, { rir: Math.round(v), rpe: 10 - Math.round(v) })
                          }
                        />
                        <button
                          type="button"
                          onClick={() => toggleComplete(ex, s.id)}
                          aria-label={`Completar serie ${s.set_index}`}
                          className={`flex size-8 items-center justify-center rounded-xl border transition-all ${
                            s.completed
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-muted/40 text-muted-foreground"
                          }`}
                        >
                          <Check className="size-4" strokeWidth={3} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => addSet(ex)}
                      className="flex items-center gap-1.5 text-xs font-bold text-primary"
                    >
                      <Plus className="size-3.5" /> Añadir serie
                    </button>
                    <div className="flex items-center gap-3">
                      {ex.sets.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removeSet(ex, ex.sets[ex.sets.length - 1]!.id)}
                          className="text-xs font-semibold text-muted-foreground"
                        >
                          Quitar serie
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeExercise(ex.key)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Quitar ${ex.exercise_name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </GlassCard>
          );
        })}
      </div>

      <Button
        variant="secondary"
        className="mt-3 h-12 w-full rounded-2xl"
        onClick={() => setPickerOpen(true)}
      >
        <Plus className="size-4" />
        Añadir ejercicio
      </Button>

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
        <Button
          className="h-14 rounded-3xl text-base font-extrabold uppercase tracking-wider"
          disabled={saving}
          onClick={finish}
        >
          {saving ? "Guardando…" : "Terminar"}
        </Button>
        <Button
          variant="ghost"
          className="h-14 rounded-3xl px-5 text-muted-foreground"
          onClick={discard}
          aria-label="Descartar entrenamiento"
        >
          <X className="size-5" />
        </Button>
      </div>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent side="bottom" className="glass-strong h-[85dvh] rounded-t-3xl border-border">
          <SheetHeader>
            <SheetTitle className="font-display">Añadir ejercicio</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-6">
            <ExercisePicker
              selected={session.exercises.map((e) => e.exercise_name)}
              onPick={(picked) => {
                update((s) => ({
                  ...s,
                  exercises: [
                    ...s.exercises,
                    {
                      key: newId(),
                      exercise_id: picked.id,
                      exercise_name: picked.name,
                      muscle: picked.muscle,
                      target_sets: 4,
                      target_reps: "8-12",
                      target_weight: null,
                      rest_seconds: 120,
                      sets: Array.from({ length: 4 }, (_, i) => makeSet(i + 1)),
                    },
                  ],
                }));
                setPickerOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}

function NumberField({
  value,
  step,
  max,
  onChange,
}: {
  value: number;
  step: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-xl bg-muted/40 px-1">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - step))}
        className="flex size-6 items-center justify-center text-muted-foreground"
        aria-label="Restar"
      >
        <Minus className="size-3" />
      </button>
      <input
        inputMode="decimal"
        value={value === 0 ? "" : String(value)}
        placeholder="0"
        onChange={(e) => {
          const next = Number(e.target.value.replace(",", "."));
          if (!Number.isNaN(next)) onChange(max ? Math.min(max, next) : next);
        }}
        className="numeric w-full min-w-0 bg-transparent py-1.5 text-center text-sm font-bold outline-none"
      />
      <button
        type="button"
        onClick={() => onChange(max ? Math.min(max, value + step) : value + step)}
        className="flex size-6 items-center justify-center text-muted-foreground"
        aria-label="Sumar"
      >
        <Plus className="size-3" />
      </button>
    </div>
  );
}
