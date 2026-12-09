"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/* Las tablas de nutrición aún no están en el tipo Database auto-generado de Supabase. */

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ForkKnife, Sun, Moon, Clock, Utensils, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMeals, logMeal, type Meal } from "@/lib/nutrition";
import { FoodSearch } from "./FoodSearch";
import { GlassCard, SectionTitle } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const MEAL_TYPES: Array<{
  id: Meal["meal_type"];
  label: string;
  Icon: React.ElementType;
}> = [
  { id: "desayuno", label: "Desayuno", Icon: Sun },
  { id: "almuerzo", label: "Almuerzo", Icon: Sun },
  { id: "merienda", label: "Merienda", Icon: Clock },
  { id: "cena", label: "Cena", Icon: Moon },
];

type MealDiaryProps = {
  userId: string;
  dateIso: string;
  onTotalsChange?: () => void;
};

export function MealDiary({ userId, dateIso, onTotalsChange }: MealDiaryProps) {
  const qc = useQueryClient();
  const [addingType, setAddingType] = useState<Meal["meal_type"] | null>(null);

  const { data: meals } = useQuery({
    queryKey: ["meals", userId, dateIso],
    queryFn: async () => {
      return getMeals(userId, dateIso);
    },
  });

  async function createMeal(
    mealType: Meal["meal_type"],
    items: Array<{
      foodId: string | null;
      foodName: string;
      quantityG: number;
      kcal: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
    }>,
  ) {
    try {
      await logMeal({
        userId,
        mealType,
        consumedOn: dateIso,
        notes: null,
        items,
      });
      setAddingType(null);
      void qc.invalidateQueries({ queryKey: ["meals", userId, dateIso] });
      void onTotalsChange?.();
      toast.success(`${mealType} registrada`);
    } catch (e) {
      toast.error("No se pudo guardar la comida");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <SectionTitle>Comidas de hoy</SectionTitle>

      {(meals ?? []).length === 0 ? (
        <div className="min-h-0 flex-1 flex flex-col items-center justify-center text-center py-10">
          <ForkKnife className="mb-2 size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Aún no has registrado comidas hoy.</p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto space-y-3 pr-2">
          {(meals ?? []).map((meal) => {
            const typeDef = MEAL_TYPES.find((m) => m.id === meal.meal_type);
            const Icon = typeDef?.Icon ?? ForkKnife;
            return (
              <GlassCard key={meal.id} className="overflow-hidden">
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-primary" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                      {meal.meal_type}
                    </span>
                  </div>
                  <span className="text-[0.6rem] text-muted-foreground">
                    {new Date(meal.created_at).toLocaleTimeString("es-ES", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="px-3 pb-3 space-y-2">
                  {(meal as any)._items?.map?.((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-muted/30"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{item.food_name}</p>
                        <p className="text-[0.55rem] text-muted-foreground truncate">
                          {item.quantity_g} g · {Math.round(item.kcal)} kcal
                        </p>
                      </div>
                      <span className="text-muted-foreground">
                        P {Math.round(item.protein_g)} · C {Math.round(item.carbs_g)} · G{" "}
                        {Math.round(item.fat_g)}
                      </span>
                    </div>
                  )) || <p className="text-xs text-muted-foreground text-center py-2">Sin items</p>}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <SectionTitle>Añadir comida</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {MEAL_TYPES.map((mt) => (
          <Button
            key={mt.id}
            variant="outline"
            className="h-10 rounded-xl text-xs font-bold flex flex-col items-center gap-1 px-2"
            disabled={addingType !== null && addingType !== mt.id}
            onClick={() => setAddingType(addingType === mt.id ? null : mt.id)}
          >
            <mt.Icon className="size-3.5" />
            <span>{mt.label}</span>
          </Button>
        ))}
      </div>

      {addingType && (
        <GlassCard className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {addingType}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setAddingType(null)}>
              <Plus className="size-4" />
            </Button>
          </div>
          <FoodSearch
            onAdd={(food, quantityG) => {
              const factor = quantityG / 100;
              const items = [
                {
                  foodId: food.id,
                  foodName: food.name,
                  quantityG,
                  kcal: Math.round(food.kcal_per_100g * factor),
                  proteinG: Math.round(food.protein_g_per_100g * factor * 10) / 10,
                  carbsG: Math.round(food.carbs_g_per_100g * factor * 10) / 10,
                  fatG: Math.round(food.fat_g_per_100g * factor * 10) / 10,
                },
              ];
              createMeal(addingType, items);
            }}
          />
        </GlassCard>
      )}
    </div>
  );
}
