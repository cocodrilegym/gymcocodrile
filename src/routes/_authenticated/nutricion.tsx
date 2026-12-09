import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Flame, Carrot, Droplets, ForkKnife } from "lucide-react";
/* eslint-disable @typescript-eslint/no-explicit-any */
/* Las tablas de nutrición aún no están en el tipo Database auto-generado de Supabase. */
import { supabase } from "@/integrations/supabase/client";
import { getDailyTotals, getNutritionGoals, type DailyTotals } from "@/lib/nutrition";
import { GlassCard, SectionTitle } from "@/components/glass";
import { NutritionSummary } from "@/components/nutrition/NutritionSummary";
import { WaterTracker } from "@/components/nutrition/WaterTracker";
import { MealDiary } from "@/components/nutrition/MealDiary";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/nutricion")({
  head: () => ({
    meta: [
      { title: "Nutrición — GYM BATTLE" },
      {
        name: "description",
        content: "Diario de comidas, registro de agua y seguimiento de macros y calorías.",
      },
    ],
  }),
  component: NutritionPage,
});

function NutritionPage() {
  const { data: auth } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  const userId = auth?.id;
  const today = new Date().toISOString().slice(0, 10);

  const [goals, setGoals] = useState<{
    target_kcal: number;
    target_protein_g: number;
    target_carbs_g: number;
    target_fat_g: number;
    target_water_ml: number;
  } | null>(null);

  const { data: totals } = useQuery({
    queryKey: ["nutrition-totals", userId, today],
    queryFn: async () => {
      if (!userId) return null;
      const data = await getDailyTotals(userId, today);
      return data as DailyTotals;
    },
    enabled: !!userId,
  });

  useEffect(() => {
    if (!userId) return;
    void (async () => {
      const g = await getNutritionGoals(userId);
      if (g) {
        setGoals({
          target_kcal: Number(g.target_kcal ?? 2000),
          target_protein_g: Number(g.target_protein_g ?? 120),
          target_carbs_g: Number(g.target_carbs_g ?? 200),
          target_fat_g: Number(g.target_fat_g ?? 65),
          target_water_ml: Number(g.target_water_ml ?? 2500),
        });
      } else {
        const { error } = await supabase.from("nutrition_goals" as any).insert({
          user_id: userId,
          target_kcal: 2000,
          target_protein_g: 120,
          target_carbs_g: 200,
          target_fat_g: 65,
          target_water_ml: 2500,
        });
        if (error) throw error;
        setGoals({
          target_kcal: 2000,
          target_protein_g: 120,
          target_carbs_g: 200,
          target_fat_g: 65,
          target_water_ml: 2500,
        });
      }
    })();
  }, [userId]);

  if (!userId) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-muted-foreground">Cargando sesión…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-8 safe-top">
      <header className="animate-rise py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Nutrición</h1>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString("es-ES", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
          </div>
          <Button asChild size="sm" className="text-xs">
            <a href="/">Volver al inicio</a>
          </Button>
        </div>
      </header>

      {goals && totals ? (
        <>
          <NutritionSummary totals={totals} goals={goals} />

          <section className="mt-6">
            <WaterTracker userId={userId} dateIso={today} targetMl={goals.target_water_ml} />
          </section>

          <section className="mt-6">
            <MealDiary
              userId={userId}
              dateIso={today}
              onTotalsChange={() => {
                // placeholder para futuras invalidaciones
              }}
            />
          </section>
        </>
      ) : (
        <GlassCard className="p-8 text-center">
          <ForkKnife className="mb-3 size-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">Cargando nutrición…</p>
        </GlassCard>
      )}
    </main>
  );
}
