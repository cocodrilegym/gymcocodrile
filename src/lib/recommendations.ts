import { type DailyTotals } from "./nutrition";
import { type PrRow } from "./battle";

export type Goal = "volumen" | "definicion" | "mantenimiento";

export type Recommendation = {
  id: string;
  title: string;
  body: string;
  tone: "info" | "success" | "warning";
  action?: string;
  link?: string;
};

/** Genera recomendaciones que cruzan entrenamiento y nutrición según el estado del día. */
export function buildRecommendations({
  goal,
  weekWorkouts,
  daysPerWeek,
  totals,
  goals,
  records,
  lastWorkout,
}: {
  goal: Goal | null;
  weekWorkouts: Array<{ total_volume?: number }>;
  daysPerWeek: number;
  totals: DailyTotals | null;
  goals: {
    target_kcal: number;
    target_protein_g: number;
    target_water_ml: number;
  } | null;
  records: PrRow[];
  lastWorkout: { started_at: string } | null;
}): Recommendation[] {
  const recs: Recommendation[] = [];
  const weekCount = weekWorkouts.length;
  const today = new Date().toISOString().slice(0, 10);
  const lastWorkoutToday = lastWorkout
    ? new Date(lastWorkout.started_at).toISOString().slice(0, 10) === today
    : false;

  // 1. Entrenamiento semanal
  if (weekCount === 0) {
    recs.push({
      id: "start-week",
      title: "Empieza la semana",
      body: "Aún no has registrado entrenamientos esta semana. Tu primer entrenamiento desbloquea la batalla y los PRs.",
      tone: "info",
      action: "Entrenar",
      link: "/entrenar",
    });
  } else if (weekCount < daysPerWeek) {
    recs.push({
      id: "keep-week",
      title: "Racha semanal",
      body: `Llevas ${weekCount} de ${daysPerWeek} entrenamientos esta semana. Falta poco para completar tu objetivo.`,
      tone: "info",
      action: "Entrenar",
      link: "/entrenar",
    });
  } else {
    recs.push({
      id: "week-complete",
      title: "Semana completada",
      body: `Has completado tus ${daysPerWeek} entrenamientos semanales. ¡Buen trabajo!`,
      tone: "success",
    });
  }

  // 2. Kcal vs objetivo
  if (totals && goals) {
    const kcalPct = Math.round((totals.kcal / goals.target_kcal) * 100);
    if (kcalPct < 50 && !lastWorkoutToday) {
      recs.push({
        id: "low-kcal",
        title: "Bajas calorías hoy",
        body: `Llevas ${Math.round(totals.kcal)} de ${goals.target_kcal} kcal. Si vas a entrenar, intenta comer más antes de la sesión.`,
        tone: "warning",
        action: "Ver nutrición",
        link: "/nutricion",
      });
    } else if (kcalPct >= 90 && goal === "definicion") {
      recs.push({
        id: "high-kcal-cut",
        title: "Cuidado con las calorías",
        body: `Llevas ${Math.round(totals.kcal)} kcal (meta de definición). Revisa las porciones si buscas perder grasa.`,
        tone: "warning",
        action: "Ver nutrición",
        link: "/nutricion",
      });
    } else if (kcalPct >= 90 && goal === "volumen") {
      recs.push({
        id: "good-volume",
        title: "Bien alimentado",
        body: `Llevas ${Math.round(totals.kcal)} kcal, cerca de tu meta de volumen. Ideal para entrenar fuerte hoy.`,
        tone: "success",
      });
    }
  }

  // 3. Agua
  if (totals && goals) {
    const waterPct = Math.round((totals.water_ml / goals.target_water_ml) * 100);
    if (waterPct < 30) {
      recs.push({
        id: "low-water",
        title: "Hidrátate",
        body: `Llevas ${Math.round(totals.water_ml)} ml de agua. Bebe más para rendir mejor en el gimnasio.`,
        tone: "warning",
        action: "Registrar agua",
        link: "/nutricion",
      });
    }
  }

  // 4. Proteína
  if (totals && goals) {
    const proteinPct = Math.round((totals.protein_g / goals.target_protein_g) * 100);
    if (proteinPct < 50 && weekCount > 0) {
      recs.push({
        id: "low-protein",
        title: "Más proteína",
        body: `Llevas ${Math.round(totals.protein_g)} g de proteína. Ayuda a la recuperación muscular después de entrenar.`,
        tone: "warning",
        action: "Ver nutrición",
        link: "/nutricion",
      });
    }
  }

  // 5. PR reciente
  const recentPR = records.slice(0, 1)[0];
  if (recentPR) {
    recs.push({
      id: "celebrate-pr",
      title: "PR reciente",
      body: `${recentPR.exercise_name}: ${recentPR.weight} kg × ${recentPR.reps}. ¡Sigue así!`,
      tone: "success",
    });
  }

  return recs;
}

/** Objetivo del usuario según su perfil. */
export function goalFromProfile(goalText: string | null | undefined): Goal | null {
  if (!goalText) return null;
  const g = goalText.toLowerCase();
  if (g.includes("ganar") || g.includes("músculo") || g.includes("fuerza")) return "volumen";
  if (
    g.includes("perder") ||
    g.includes("grasa") ||
    g.includes("definicion") ||
    g.includes("definición")
  )
    return "definicion";
  if (g.includes("mantenimiento") || g.includes("recomposici")) return "mantenimiento";
  return null;
}
