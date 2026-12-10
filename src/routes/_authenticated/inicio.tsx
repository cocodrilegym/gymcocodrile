import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  Flame,
  Play,
  Sparkles,
  Swords,
  Trophy,
  Zap,
  Droplets,
  Scale,
  TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard, SectionTitle, StatTile } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { battleScore, buildBattle, type PrRow } from "@/lib/battle";
import { getGymBro, getProfile, getRecords, getRoutines, getWorkouts } from "@/lib/data";
import { fmtVolume, levelFor, relativeDay, startOfWeek } from "@/lib/gym";
import { useLiveSession } from "@/lib/session";
import { getDailyTotals, getNutritionGoals, type DailyTotals } from "@/lib/nutrition";
import { getLastWeight } from "@/lib/symmetry";
import { buildRecommendations, goalFromProfile, type Goal } from "@/lib/recommendations";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: "Inicio — GYM BATTLE" },
      {
        name: "description",
        content: "Tu panel unificado: entrenamiento, nutrición, físico y recomendaciones del día.",
      },
      { property: "og:title", content: "Inicio — GYM BATTLE" },
      {
        property: "og:description",
        content: "Entrena, come, mide tu físico y progresa en una sola pantalla.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { session } = useLiveSession();

  const { data: auth } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  const userId = auth?.id;
  const today = new Date().toISOString().slice(0, 10);
  const weekStart = startOfWeek().toISOString();

  const { data, isLoading } = useQuery({
    queryKey: ["home"],
    queryFn: async () => {
      if (!userId) return null;
      const [profile, workouts, weekWorkouts, records, routines, bro] = await Promise.all([
        getProfile(userId),
        getWorkouts(userId),
        getWorkouts(userId, weekStart),
        getRecords(userId),
        getRoutines(userId),
        getGymBro(userId),
      ]);
      let broRecords: PrRow[] = [];
      if (bro) broRecords = (await getRecords(bro.id)) as PrRow[];
      const challenges = await supabase
        .from("challenges")
        .select("*")
        .eq("status", "active")
        .order("ends_on")
        .limit(1);
      return {
        profile,
        workouts,
        weekWorkouts,
        records,
        routines,
        bro,
        broRecords,
        challenge: challenges.data?.[0] ?? null,
      };
    },
    enabled: !!userId,
  });

  const { data: nutrition, isLoading: nutritionLoading } = useQuery({
    queryKey: ["home-nutrition", userId, today],
    queryFn: async () => {
      if (!userId) return null;
      const [goals, totals] = await Promise.all([
        getNutritionGoals(userId),
        getDailyTotals(userId, today),
      ]);
      return { goals, totals };
    },
    enabled: !!userId,
  });

  const { data: weightData } = useQuery({
    queryKey: ["home-weight", userId],
    queryFn: async () => {
      if (!userId) return null;
      return getLastWeight(userId);
    },
    enabled: !!userId,
  });

  const profile = data?.profile;
  const level = levelFor(profile?.xp ?? 0);
  const weekVolume = (data?.weekWorkouts ?? []).reduce(
    (t, w) => t + Number(w.total_volume ?? 0),
    0,
  );
  const last = data?.workouts?.[0];
  const lines = buildBattle((data?.records ?? []) as PrRow[], data?.broRecords ?? []);
  const score = battleScore(lines);
  const todayRoutine = data?.routines?.[0];

  const goal: Goal | null = goalFromProfile(profile?.goal);
  const [manualGoal, setManualGoal] = useState<Goal | null>(null);

  useEffect(() => {
    if (goal && !manualGoal) setManualGoal(goal);
  }, [goal, manualGoal]);

  const recommendations = buildRecommendations({
    goal: manualGoal,
    weekWorkouts: data?.weekWorkouts ?? [],
    daysPerWeek: profile?.days_per_week ?? 4,
    totals: nutrition?.totals ?? null,
    goals: nutrition?.goals ?? null,
    records: data?.records ?? [],
    lastWorkout: last ?? null,
  });

  if (!userId) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-muted-foreground">Cargando sesión…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-8 safe-top">
      <header className="animate-rise flex items-center justify-between py-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {new Date().toLocaleDateString("es-ES", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Hola, {profile?.display_name?.split(" ")[0] ?? "atleta"}
          </h1>
        </div>
        <Link
          to="/perfil"
          className="glass flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold"
        >
          <Zap className="size-3.5 text-primary" />
          Nv {level.level} · {level.name}
        </Link>
      </header>

      {session ? (
        <GlassCard strong glow="primary" className="animate-rise mb-4 flex items-center gap-3 p-4">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
            <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-bold">Entrenamiento en curso</p>
            <p className="text-xs text-muted-foreground">{session.name}</p>
          </div>
          <Button asChild size="sm">
            <Link to="/sesion">Continuar</Link>
          </Button>
        </GlassCard>
      ) : null}

      <Button
        asChild
        size="lg"
        className="animate-pulse-ring h-16 w-full rounded-3xl text-base font-extrabold uppercase tracking-wider mb-4"
      >
        <Link to="/entrenar">
          <Play className="size-5" fill="currentColor" />
          Empezar entrenamiento
        </Link>
      </Button>

      {/* Métricas del día */}
      <section className="mb-4">
        <SectionTitle>Tu día</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <StatTile
            label="Esta semana"
            value={data?.weekWorkouts?.length ?? 0}
            unit={`/ ${profile?.days_per_week ?? 4}`}
            hint="entrenamientos"
            tone="primary"
          />
          <StatTile label="Volumen semanal" value={fmtVolume(weekVolume)} tone="accent" />
          {nutrition && !nutritionLoading ? (
            <>
              <StatTile
                label="Kcal hoy"
                value={Math.round(nutrition.totals.kcal)}
                unit="kcal"
                tone="primary"
                hint={`${Math.round((nutrition.totals.kcal / nutrition.goals!.target_kcal) * 100)}% de la meta`}
              />
              <StatTile
                label="Agua hoy"
                value={Math.round(nutrition.totals.water_ml)}
                unit="ml"
                tone="accent"
                hint={`${Math.round((nutrition.totals.water_ml / nutrition.goals!.target_water_ml) * 100)}% de la meta`}
              />
            </>
          ) : (
            <GlassCard className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Cargando nutrición…</p>
            </GlassCard>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <StatTile
            label="Peso"
            value={weightData ? `${Number(weightData.weight_kg)} kg` : "—"}
            unit=""
            tone="primary"
            hint={
              weightData?.measured_on
                ? new Date(weightData?.measured_on).toLocaleDateString("es-ES", {
                    day: "numeric",
                    month: "short",
                  })
                : "Sin registros"
            }
          />
          <StatTile label="XP total" value={profile?.xp ?? 0} tone="primary" hint={level.name} />
        </div>
      </section>

      {/* Objetivo */}
      <section className="mb-4">
        <SectionTitle>Objetivo</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {(["volumen", "definicion", "mantenimiento"] as const).map((g) => {
            const labels: Record<string, string> = {
              volumen: "Volumen",
              definicion: "Definición",
              mantenimiento: "Mantenimiento",
            };
            const active = manualGoal === g;
            return (
              <button
                key={g}
                onClick={() => setManualGoal(g)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
                  active
                    ? "border-primary/50 bg-primary/20 text-primary"
                    : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {labels[g]}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[0.6rem] text-muted-foreground">
          {manualGoal === "volumen"
            ? "Prioriza ganar músculo y fuerza. Come más de lo que gastas."
            : manualGoal === "definicion"
              ? "Prioriza perder grasa manteniendo el músculo. Déficit calórico moderado."
              : "Mantén tu peso actual. Entrena y come equilibrado."}
        </p>
      </section>

      {/* Recomendaciones cruzadas */}
      <section className="mb-4">
        <SectionTitle>Recomendaciones de hoy</SectionTitle>
        <div className="space-y-2">
          {recommendations.length === 0 ? (
            <GlassCard className="p-4 text-center text-sm text-muted-foreground">
              Todo en orden. Sigue así.
            </GlassCard>
          ) : (
            recommendations.map((r) => (
              <GlassCard
                key={r.id}
                className={`p-3.5 border-l-4 ${r.tone === "warning" ? "border-rival" : "border-accent"} ${r.tone === "success" ? "bg-primary/5" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{r.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{r.body}</p>
                  </div>
                  {r.action && r.link ? (
                    <Button asChild size="sm" variant="outline" className="text-xs">
                      <Link to={r.link}>{r.action}</Link>
                    </Button>
                  ) : null}
                </div>
              </GlassCard>
            ))
          )}
        </div>
      </section>

      {/* Batalla */}
      {data?.bro ? (
        <section className="mb-4">
          <SectionTitle
            action={
              <Link to="/batalla" className="text-xs font-semibold text-primary">
                Ver batalla
              </Link>
            }
          >
            Batalla
          </SectionTitle>
          <GlassCard strong glow={score.you >= score.bro ? "primary" : "rival"} className="p-5">
            <div className="flex items-center justify-between">
              <div className="text-center">
                <p className="text-[0.6rem] font-bold uppercase tracking-widest text-primary">Tú</p>
                <p className="numeric mt-1 text-5xl font-extrabold text-primary">{score.you}</p>
              </div>
              <Swords className="size-6 text-muted-foreground" />
              <div className="text-center">
                <p className="text-[0.6rem] font-bold uppercase tracking-widest text-rival">
                  {data.bro.display_name}
                </p>
                <p className="numeric mt-1 text-5xl font-extrabold text-rival">{score.bro}</p>
              </div>
            </div>
          </GlassCard>
        </section>
      ) : null}

      {/* Último entrenamiento */}
      <section className="mb-4">
        <SectionTitle>Último entrenamiento</SectionTitle>
        <GlassCard className="p-4">
          {last ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display font-bold">{last.name}</p>
                <p className="text-xs text-muted-foreground">
                  {relativeDay(last.started_at)} · {Math.round((last.duration_seconds ?? 0) / 60)}{" "}
                  min
                </p>
              </div>
              <p className="numeric text-2xl font-bold text-accent">
                {fmtVolume(Number(last.total_volume ?? 0))}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Todavía no has registrado ningún entrenamiento.
            </p>
          )}
        </GlassCard>
      </section>

      {/* PRs recientes */}
      <section>
        <SectionTitle>PRs recientes</SectionTitle>
        <div className="space-y-2">
          {(data?.records ?? []).slice(0, 4).map((pr) => (
            <GlassCard key={pr.id} className="flex items-center gap-3 p-3.5">
              <Trophy className="size-4 shrink-0 text-warning" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{pr.exercise_name}</p>
                <p className="text-xs text-muted-foreground">{relativeDay(pr.achieved_at)}</p>
              </div>
              <p className="numeric text-lg font-bold text-primary">
                {pr.weight}
                <span className="text-xs"> kg × {pr.reps}</span>
              </p>
            </GlassCard>
          ))}
          {(data?.records ?? []).length === 0 ? (
            <GlassCard className="p-4 text-sm text-muted-foreground">
              Aún no hay récords. El primero llega en tu próxima sesión.
            </GlassCard>
          ) : null}
        </div>
      </section>

      {data?.challenge ? (
        <section className="mt-6">
          <SectionTitle>Próximo reto</SectionTitle>
          <GlassCard glow="rival" className="p-4">
            <div className="flex items-center gap-3">
              <Flame className="size-5 text-rival" />
              <div className="flex-1">
                <p className="font-display font-bold">{data.challenge.title}</p>
                <p className="text-xs text-muted-foreground">
                  Termina el{" "}
                  {new Date(data.challenge.ends_on).toLocaleDateString("es-ES", {
                    day: "numeric",
                    month: "long",
                  })}
                </p>
              </div>
              <Button asChild size="sm" variant="secondary">
                <Link to="/batalla">Ver</Link>
              </Button>
            </div>
          </GlassCard>
        </section>
      ) : null}
    </main>
  );
}

function cn(...classes: (string | undefined | null | boolean)[]): string {
  return classes.filter(Boolean).join(" ");
}
