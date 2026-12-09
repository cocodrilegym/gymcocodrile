import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Chip, GlassCard, SectionTitle, StatTile } from "@/components/glass";
import { getRecords, getSets, getWorkouts } from "@/lib/data";
import { RANGES, daysAgo, fmtVolume, relativeDay, type RangeKey } from "@/lib/gym";

export const Route = createFileRoute("/_authenticated/progreso")({
  head: () => ({
    meta: [
      { title: "Progreso — GYM BATTLE" },
      {
        name: "description",
        content: "Gráficos de volumen, frecuencia y evolución de tus récords.",
      },
      { property: "og:title", content: "Progreso — GYM BATTLE" },
      {
        property: "og:description",
        content: "Volumen, frecuencia y récords a lo largo del tiempo.",
      },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const [range, setRange] = useState<RangeKey>("30d");
  const days = RANGES.find((r) => r.key === range)!.days;
  const since = daysAgo(days).toISOString();

  const { data } = useQuery({
    queryKey: ["progress", range],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user!.id;
      const [workouts, sets, records] = await Promise.all([
        getWorkouts(userId, since),
        getSets(userId, since),
        getRecords(userId),
      ]);
      return { workouts, sets, records };
    },
  });

  const volumeSeries = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const w of data?.workouts ?? []) {
      const key = new Date(w.started_at).toISOString().slice(0, 10);
      buckets.set(key, (buckets.get(key) ?? 0) + Number(w.total_volume ?? 0));
    }
    return [...buckets.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, volume]) => ({
        date: new Date(date).toLocaleDateString("es-ES", { day: "numeric", month: "short" }),
        volume: Math.round(volume),
      }));
  }, [data]);

  const muscleSplit = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const s of data?.sets ?? []) {
      const key = s.muscle ?? "Otros";
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    return [...buckets.entries()].sort((a, b) => b[1] - a[1]);
  }, [data]);

  const totalVolume = (data?.workouts ?? []).reduce((t, w) => t + Number(w.total_volume ?? 0), 0);
  const totalSets = (data?.sets ?? []).length;
  const maxMuscle = muscleSplit[0]?.[1] ?? 1;

  const topExercise = data?.records?.[0]?.exercise_name ?? null;
  const strengthSeries = useMemo(() => {
    if (!topExercise) return [];
    const rows = (data?.sets ?? []).filter((s) => s.exercise_name === topExercise);
    const buckets = new Map<string, number>();
    for (const s of rows) {
      const key = new Date(s.performed_at).toISOString().slice(0, 10);
      const e1rm = s.weight * (1 + s.reps / 30);
      buckets.set(key, Math.max(buckets.get(key) ?? 0, Math.round(e1rm)));
    }
    return [...buckets.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, kg]) => ({
        date: new Date(date).toLocaleDateString("es-ES", { day: "numeric", month: "short" }),
        kg,
      }));
  }, [data, topExercise]);

  return (
    <main className="mx-auto w-full max-w-md px-4 safe-top">
      <header className="animate-rise py-5">
        <h1 className="font-display text-2xl font-bold">Progreso</h1>
        <p className="text-sm text-muted-foreground">Los números no mienten.</p>
      </header>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {RANGES.map((r) => (
          <Chip key={r.key} active={range === r.key} onClick={() => setRange(r.key)}>
            {r.label}
          </Chip>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <StatTile label="Entrenamientos" value={data?.workouts?.length ?? 0} tone="primary" />
        <StatTile label="Series" value={totalSets} />
        <StatTile label="Volumen total" value={fmtVolume(totalVolume)} tone="accent" />
        <StatTile label="Récords" value={data?.records?.length ?? 0} tone="primary" />
      </div>

      <section className="mt-6">
        <SectionTitle>Volumen por sesión</SectionTitle>
        <GlassCard className="p-3 pt-5">
          {volumeSeries.length > 1 ? (
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={volumeSeries}>
                <defs>
                  <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  stroke="var(--color-muted-foreground)"
                />
                <YAxis tick={{ fontSize: 10 }} stroke="var(--color-muted-foreground)" width={38} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 16,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="var(--color-primary)"
                  strokeWidth={2.5}
                  fill="url(#vol)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">
              Necesitas al menos dos entrenamientos para ver la curva.
            </p>
          )}
        </GlassCard>
      </section>

      {strengthSeries.length > 1 ? (
        <section className="mt-6">
          <SectionTitle>Fuerza estimada · {topExercise}</SectionTitle>
          <GlassCard className="p-3 pt-5">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={strengthSeries}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  stroke="var(--color-muted-foreground)"
                />
                <YAxis tick={{ fontSize: 10 }} stroke="var(--color-muted-foreground)" width={38} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 16,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="kg"
                  stroke="var(--color-accent)"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </GlassCard>
        </section>
      ) : null}

      <section className="mt-6">
        <SectionTitle>Series por músculo</SectionTitle>
        <GlassCard className="space-y-2.5 p-4">
          {muscleSplit.map(([muscle, count]) => (
            <div key={muscle}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold">{muscle}</span>
                <span className="numeric text-muted-foreground">{count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted/50">
                <div
                  className="h-full rounded-full bg-primary/80"
                  style={{ width: `${(count / maxMuscle) * 100}%` }}
                />
              </div>
            </div>
          ))}
          {muscleSplit.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin series registradas en este periodo.</p>
          ) : null}
        </GlassCard>
      </section>

      <section className="mt-6">
        <SectionTitle>Historial</SectionTitle>
        <div className="space-y-2">
          {(data?.workouts ?? []).slice(0, 15).map((w) => (
            <GlassCard key={w.id} className="flex items-center justify-between p-3.5">
              <div>
                <p className="text-sm font-semibold">{w.name}</p>
                <p className="text-xs text-muted-foreground">
                  {relativeDay(w.started_at)} · {Math.round((w.duration_seconds ?? 0) / 60)} min
                </p>
              </div>
              <p className="numeric font-bold text-accent">
                {fmtVolume(Number(w.total_volume ?? 0))}
              </p>
            </GlassCard>
          ))}
        </div>
      </section>
    </main>
  );
}
