"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/* Las tablas de nutrición aún no están en el tipo Database auto-generado de Supabase. */

import { Flame, Egg, Carrot, Droplets } from "lucide-react";
import { GlassCard, StatTile } from "@/components/glass";

type MacroStat = {
  icon: React.ElementType;
  label: string;
  value: number;
  unit: string;
  target: number;
  tone: "default" | "primary" | "accent";
};

type NutritionSummaryProps = {
  totals: { kcal: number; protein_g: number; carbs_g: number; fat_g: number; water_ml: number };
  goals: {
    target_kcal: number;
    target_protein_g: number;
    target_carbs_g: number;
    target_fat_g: number;
    target_water_ml: number;
  };
};

const STATS: Array<{
  key: keyof NutritionSummaryProps["totals"];
  icon: React.ElementType;
  label: string;
  unit: string;
  tone: "default" | "primary" | "accent";
}> = [
  { key: "kcal", icon: Flame, label: "Kcal", unit: "kcal", tone: "primary" },
  { key: "protein_g", icon: Egg, label: "Proteína", unit: "g", tone: "accent" },
  { key: "carbs_g", icon: Carrot, label: "Carbohidratos", unit: "g", tone: "default" },
  { key: "fat_g", icon: Droplets, label: "Grasas", unit: "g", tone: "default" },
];

export function NutritionSummary({ totals, goals }: NutritionSummaryProps) {
  const pct = (current: number, target: number) => {
    if (!target || target <= 0) return 0;
    return Math.min(100, Math.round((current / target) * 100));
  };

  return (
    <GlassCard className="p-4">
      <div className="mb-4 grid grid-cols-2 gap-3">
        {STATS.map(({ key, icon: Icon, label, unit, tone }) => {
          const current = totals[key];
          const targetMap: Record<string, number> = {
            kcal: goals.target_kcal,
            protein_g: goals.target_protein_g,
            carbs_g: goals.target_carbs_g,
            fat_g: goals.target_fat_g,
            water_ml: goals.target_water_ml,
          };
          const target = targetMap[key] ?? 0;
          return (
            <StatTile
              key={key}
              label={label}
              value={Math.round(current)}
              unit={unit}
              hint={`${pct(current, target)}% de la meta`}
              tone={tone as any}
            />
          );
        })}
      </div>

      <div className="space-y-2">
        {STATS.map(({ key, icon: Icon, label, unit }) => {
          const current = totals[key];
          const targetMap: Record<string, number> = {
            kcal: goals.target_kcal,
            protein_g: goals.target_protein_g,
            carbs_g: goals.target_carbs_g,
            fat_g: goals.target_fat_g,
            water_ml: goals.target_water_ml,
          };
          const target = targetMap[key] ?? 0;
          const percent = pct(current, target);
          return (
            <div key={key} className="space-y-1">
              <div className="flex justify-between text-[0.62rem]">
                <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                  {label}
                </span>
                <span className="font-bold text-foreground">
                  {Math.round(current)}
                  {unit} / {target}
                  {unit}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted/50">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    percent >= 100 ? "bg-primary" : "bg-accent"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
