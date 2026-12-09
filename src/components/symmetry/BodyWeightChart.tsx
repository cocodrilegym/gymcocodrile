"use client";

import { useQuery } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getBodyWeightHistory } from "@/lib/symmetry";
import { GlassCard, SectionTitle } from "@/components/glass";

type BodyWeightChartProps = {
  userId: string;
};

export function BodyWeightChart({ userId }: BodyWeightChartProps) {
  const { data } = useQuery({
    queryKey: ["body-weight", userId],
    queryFn: async () => getBodyWeightHistory(userId),
  });

  const rows = data ?? [];

  if (rows.length < 2) {
    return (
      <GlassCard className="p-6 text-center">
        <SectionTitle>Evolución de peso</SectionTitle>
        <p className="text-sm text-muted-foreground">
          Necesitas al menos dos registros para ver la curva.
        </p>
      </GlassCard>
    );
  }

  const chartData = rows.map((r) => ({
    date: new Date(r.measured_on).toLocaleDateString("es-ES", {
      day: "numeric",
      month: "short",
    }),
    weight: Number(r.weight_kg),
  }));

  const first = chartData[0]!.weight;
  const last = chartData[chartData.length - 1]!.weight;
  const diff = last - first;

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-4">
        <SectionTitle>Evolución de peso</SectionTitle>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Cambio</p>
          <p className={`text-lg font-bold ${diff >= 0 ? "text-rival" : "text-primary"}`}>
            {diff >= 0 ? "+" : ""}
            {diff.toFixed(1)} kg
          </p>
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <defs>
              <linearGradient id="weightColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--color-muted-foreground)" />
            <YAxis tick={{ fontSize: 10 }} stroke="var(--color-muted-foreground)" width={40} />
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
              dataKey="weight"
              stroke="var(--color-primary)"
              strokeWidth={3}
              dot={false}
              fill="url(#weightColor)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
