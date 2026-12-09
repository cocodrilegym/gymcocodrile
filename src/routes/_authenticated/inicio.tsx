import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flame, Play, Sparkles, Swords, Trophy, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard, SectionTitle, StatTile } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { battleScore, buildBattle, type PrRow } from "@/lib/battle";
import { getGymBro, getProfile, getRecords, getRoutines, getWorkouts } from "@/lib/data";
import { fmtVolume, levelFor, relativeDay, startOfWeek } from "@/lib/gym";
import { useLiveSession } from "@/lib/session";
import { getDailyTotals, getNutritionGoals } from "@/lib/nutrition";
import { Droplets } from "lucide-react";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: "Inicio — GYM BATTLE" },
      {
        name: "description",
        content: "Tu resumen de entrenamiento: racha, volumen semanal, PRs recientes y la batalla.",
      },
      { property: "og:title", content: "Inicio — GYM BATTLE" },
      { property: "og:description", content: "Racha, volumen, PRs y tu batalla en directo." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { session } = useLiveSession();

  const { data, isLoading } = useQuery({
    queryKey: ["home"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user!.id;
      const weekStart = startOfWeek().toISOString();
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
  });

  const profile = data?.profile;
  const level = levelFor(profile?.xp ?? 0);

  const { data: sessionUser } = useQuery({
    queryKey: ["session-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  const userId = sessionUser?.id;
  const today = new Date().toISOString().slice(0, 10);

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
  const weekVolume = (data?.weekWorkouts ?? []).reduce(
    (t, w) => t + Number(w.total_volume ?? 0),
    0,
  );
  const last = data?.workouts?.[0];
  const lines = buildBattle((data?.records ?? []) as PrRow[], data?.broRecords ?? []);
  const score = battleScore(lines);
  const todayRoutine = data?.routines?.[0];

  return (
    <main className="mx-auto w-full max-w-md px-4 safe-top">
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
        className="animate-pulse-ring h-16 w-full rounded-3xl text-base font-extrabold uppercase tracking-wider"
      >
        <Link to="/entrenar">
          <Play className="size-5" fill="currentColor" />
          Empezar entrenamiento
        </Link>
      </Button>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <StatTile
          label="Racha"
          value={profile?.streak_days ?? 0}
          unit="días"
          tone="primary"
          hint={profile?.streak_days ? "No la rompas" : "Entrena hoy y empieza"}
        />
        <StatTile
          label="Esta semana"
          value={data?.weekWorkouts?.length ?? 0}
          unit={`/ ${profile?.days_per_week ?? 4}`}
          hint="entrenamientos"
        />
        <StatTile label="Volumen semanal" value={fmtVolume(weekVolume)} tone="accent" />
        <StatTile label="XP total" value={profile?.xp ?? 0} tone="primary" hint={level.name} />
      </div>

      {nutrition && !nutritionLoading ? (
        <section className="mt-6">
          <SectionTitle
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  window.location.href = "/nutricion";
                }}
              >
                Ver diario
              </Button>
            }
          >
            Nutrición hoy
          </SectionTitle>
          <GlassCard className="p-4">
            <div className="grid grid-cols-2 gap-3">
              <StatTile
                label="Kcal"
                value={Math.round(nutrition.totals.kcal)}
                unit="kcal"
                tone="primary"
                hint={`${Math.round((nutrition.totals.kcal / nutrition.goals!.target_kcal) * 100)}% de la meta`}
              />
              <StatTile
                label="Agua"
                value={Math.round(nutrition.totals.water_ml)}
                unit="ml"
                tone="accent"
                hint={`${Math.round((nutrition.totals.water_ml / nutrition.goals!.target_water_ml) * 100)}% de la meta`}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <StatTile
                label="Proteína"
                value={Math.round(nutrition.totals.protein_g)}
                unit="g"
                hint={`${Math.round((nutrition.totals.protein_g / nutrition.goals!.target_protein_g) * 100)}%`}
              />
              <StatTile
                label="Carbos / Grasas"
                value={`${Math.round(nutrition.totals.carbs_g)} / ${Math.round(nutrition.totals.fat_g)}`}
                unit="g"
                hint="C / G"
              />
            </div>
          </GlassCard>
        </section>
      ) : null}

      <GlassCard className="mt-3 p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-muted-foreground">
            Nivel {level.level} · {level.name}
          </span>
          <span className="text-muted-foreground">
            {level.nextName ? `${level.toNext} XP → ${level.nextName}` : "Nivel máximo"}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted/50">
          <div
            className="h-full rounded-full bg-primary transition-all duration-700"
            style={{ width: `${Math.round(level.progress * 100)}%` }}
          />
        </div>
      </GlassCard>

      <section className="mt-6">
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
          {data?.bro ? (
            <>
              <div className="flex items-center justify-between">
                <div className="text-center">
                  <p className="text-[0.6rem] font-bold uppercase tracking-widest text-primary">
                    Tú
                  </p>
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
              <p className="mt-4 text-center text-xs text-muted-foreground">
                {score.you === score.bro
                  ? "Empate técnico. Toca romperlo."
                  : score.you > score.bro
                    ? "Vas ganando. Mantén el ritmo."
                    : `${data.bro.display_name} va por delante. A por él.`}
              </p>
            </>
          ) : (
            <div className="text-center">
              <Swords className="mx-auto mb-2 size-6 text-rival" />
              <p className="font-display text-sm font-semibold">Aún no tienes gym bro</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Invítalo desde la pestaña Batalla y empieza a competir.
              </p>
              <Button asChild size="sm" variant="secondary" className="mt-3">
                <Link to="/batalla">Invitar</Link>
              </Button>
            </div>
          )}
        </GlassCard>
      </section>

      <section className="mt-6">
        <SectionTitle>Hoy</SectionTitle>
        <GlassCard className="p-4">
          {todayRoutine ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold">{todayRoutine.name}</p>
                <p className="text-xs text-muted-foreground">
                  {todayRoutine.routine_exercises?.length ?? 0} ejercicios ·{" "}
                  {todayRoutine.source === "ai" ? "creada por tu IA" : "rutina propia"}
                </p>
              </div>
              <Button asChild size="sm">
                <Link to="/entrenar">Entrenar</Link>
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold">Sin rutina todavía</p>
                <p className="text-xs text-muted-foreground">Deja que tu entrenador IA la cree.</p>
              </div>
              <Button asChild size="sm" variant="secondary">
                <Link to="/coach">
                  <Sparkles className="size-4" />
                  IA
                </Link>
              </Button>
            </div>
          )}
        </GlassCard>
      </section>

      <section className="mt-6">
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
              {isLoading ? "Cargando…" : "Todavía no has registrado ningún entrenamiento."}
            </p>
          )}
        </GlassCard>
      </section>

      <section className="mt-6">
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
