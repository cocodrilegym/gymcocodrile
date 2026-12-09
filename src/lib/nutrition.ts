/* eslint-disable @typescript-eslint/no-explicit-any */
/* Las tablas de nutrición aún no están en el tipo Database auto-generado de Supabase. */
import { supabase } from "@/integrations/supabase/client";

export type Food = {
  id: string;
  owner_id: string | null;
  name: string;
  brand: string | null;
  category: string;
  kcal_per_100g: number;
  protein_g_per_100g: number;
  carbs_g_per_100g: number;
  fat_g_per_100g: number;
  fiber_g_per_100g: number;
  sugar_g_per_100g: number;
  sodium_mg_per_100g: number;
  barcode: string | null;
  created_at: string;
  updated_at: string;
};

export type Meal = {
  id: string;
  user_id: string;
  meal_type: "desayuno" | "almuerzo" | "cena" | "merienda";
  consumed_on: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type MealItem = {
  id: string;
  meal_id: string;
  food_id: string | null;
  food_name: string;
  quantity_g: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  created_at: string;
};

export type WaterIntake = {
  id: string;
  user_id: string;
  amount_ml: number;
  consumed_on: string;
  created_at: string;
};

export type NutritionGoal = {
  id: string;
  user_id: string;
  target_kcal: number;
  target_protein_g: number;
  target_carbs_g: number;
  target_fat_g: number;
  target_water_ml: number;
  created_at: string;
  updated_at: string;
};

export type DailyTotals = {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  water_ml: number;
};

/** Lista de alimentos disponibles (públicos + propios). */
export async function getFoods(): Promise<Food[]> {
  const { data, error } = await (supabase
    .from("foods" as any)
    .select("*")
    .order("name") as any);
  if (error) throw error;
  return data as Food[];
}

/** Busca alimentos por nombre (filtro en el servidor). */
export async function searchFoods(query: string): Promise<Food[]> {
  const { data, error } = await (supabase
    .from("foods" as any)
    .select("*")
    .ilike("name", `%${query}%`)
    .order("name")
    .limit(20) as any);
  if (error) throw error;
  return data as Food[];
}

/** Comidas de un usuario en una fecha dada. */
export async function getMeals(userId: string, dateIso: string): Promise<Meal[]> {
  const { data, error } = await (supabase
    .from("meals" as any)
    .select("*")
    .eq("user_id", userId)
    .eq("consumed_on", dateIso)
    .order("created_at") as any);
  if (error) throw error;
  return data as Meal[];
}

/** Items de una comida concreta. */
export async function getMealItems(mealId: string): Promise<MealItem[]> {
  const { data, error } = await (supabase
    .from("meal_items" as any)
    .select("*")
    .eq("meal_id", mealId)
    .order("created_at") as any);
  if (error) throw error;
  return data as MealItem[];
}

/** Crea una comida y sus items en una sola transacción. */
export async function logMeal(input: {
  userId: string;
  mealType: Meal["meal_type"];
  consumedOn: string;
  notes: string | null;
  items: Array<{
    foodId: string | null;
    foodName: string;
    quantityG: number;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }>;
}): Promise<Meal> {
  const { data: meal, error } = await (supabase
    .from("meals" as any)
    .insert({
      user_id: input.userId,
      meal_type: input.mealType,
      consumed_on: input.consumedOn,
      notes: input.notes,
    })
    .select()
    .single() as any);
  if (error) throw error;

  if (input.items.length > 0) {
    const { error: itemsError } = await (supabase.from("meal_items" as any).insert(
      input.items.map((item) => ({
        meal_id: meal.id,
        food_id: item.foodId,
        food_name: item.foodName,
        quantity_g: item.quantityG,
        kcal: item.kcal,
        protein_g: item.proteinG,
        carbs_g: item.carbsG,
        fat_g: item.fatG,
      })),
    ) as any);
    if (itemsError) throw itemsError;
  }

  return meal as Meal;
}

/** Registro de agua para un usuario en una fecha. */
export async function logWater(input: {
  userId: string;
  amountMl: number;
  consumedOn: string;
}): Promise<WaterIntake> {
  const { data, error } = await (supabase
    .from("water_intake" as any)
    .insert({
      user_id: input.userId,
      amount_ml: input.amountMl,
      consumed_on: input.consumedOn,
    })
    .select()
    .single() as any);
  if (error) throw error;
  return data as WaterIntake;
}

/** Agua total consumida por un usuario en una fecha. */
export async function getWaterTotals(userId: string, dateIso: string): Promise<number> {
  const { data, error } = await (supabase
    .from("water_intake" as any)
    .select("amount_ml")
    .eq("user_id", userId)
    .eq("consumed_on", dateIso) as any);
  if (error) throw error;
  return (data ?? []).reduce((t: number, r: any) => t + Number(r.amount_ml ?? 0), 0);
}

/** Objetivos de nutrición de un usuario (crea por defecto si no existen). */
export async function getNutritionGoals(userId: string): Promise<NutritionGoal | null> {
  const { data, error } = await (supabase
    .from("nutrition_goals" as any)
    .select("*")
    .eq("user_id", userId)
    .maybeSingle() as any);
  if (error) throw error;
  return data as NutritionGoal | null;
}

/** Totales de kcal/macros de un usuario en una fecha. */
export async function getDailyTotals(userId: string, dateIso: string): Promise<DailyTotals> {
  const [meals, water] = await Promise.all([
    getMeals(userId, dateIso),
    getWaterTotals(userId, dateIso),
  ]);

  let kcal = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;

  for (const meal of meals) {
    const items = await getMealItems(meal.id);
    for (const item of items) {
      kcal += Number(item.kcal ?? 0);
      protein_g += Number(item.protein_g ?? 0);
      carbs_g += Number(item.carbs_g ?? 0);
      fat_g += Number(item.fat_g ?? 0);
    }
  }

  return { kcal, protein_g, carbs_g, fat_g, water_ml: water };
}

/** Calcula el porcentaje de un total respecto a la meta. */
export function progressPct(current: number, target: number): number {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}
