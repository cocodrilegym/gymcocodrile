export const LEVELS = [
  { name: "Novato", min: 0 },
  { name: "Aspirante", min: 500 },
  { name: "Constante", min: 1500 },
  { name: "Fuerte", min: 3500 },
  { name: "Máquina", min: 7000 },
  { name: "Bestia", min: 12000 },
  { name: "Élite", min: 20000 },
] as const;

export const XP_RULES = {
  workout: 60,
  routineCompleted: 40,
  personalRecord: 120,
  challengeWon: 200,
  streakDay: 15,
  volumeMilestone: 25,
} as const;

export function levelFor(xp: number) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i]!.min) index = i;
  }
  const current = LEVELS[index]!;
  const next = LEVELS[index + 1];
  const span = next ? next.min - current.min : 1;
  const progress = next ? Math.min(1, (xp - current.min) / span) : 1;
  return {
    index,
    name: current.name,
    level: index + 1,
    nextName: next?.name ?? null,
    nextAt: next?.min ?? null,
    toNext: next ? Math.max(0, next.min - xp) : 0,
    progress,
  };
}

/** Epley formula, capped so single-rep sets stay honest. */
export function estimate1RM(weight: number, reps: number) {
  if (!weight || !reps) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export const MUSCLES = [
  "Pecho",
  "Espalda",
  "Hombros",
  "Bíceps",
  "Tríceps",
  "Piernas",
  "Glúteos",
  "Abdomen",
  "Antebrazo",
] as const;

export const EQUIPMENT = [
  "Gimnasio completo",
  "Mancuernas",
  "Barra",
  "Poleas",
  "Máquinas",
  "Bandas",
  "Peso corporal",
] as const;

export const GOALS = [
  "Ganar músculo",
  "Ganar fuerza",
  "Perder grasa",
  "Recomposición",
  "Mejorar rendimiento",
  "Personalizado",
] as const;

export const EXPERIENCE = ["Principiante", "Intermedio", "Avanzado"] as const;

export function fmtKg(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  const rounded = Math.round(value * 10) / 10;
  return `${rounded.toString().replace(".", ",")} kg`;
}

export function fmtVolume(value: number) {
  if (value >= 1000) return `${(Math.round(value / 100) / 10).toString().replace(".", ",")}t`;
  return `${Math.round(value)} kg`;
}

export function fmtDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function startOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // monday = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d;
}

export function daysAgo(n: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

export function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function relativeDay(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  const diff = Math.floor(
    (today.setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400000,
  );
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Ayer";
  if (diff < 7) return `Hace ${diff} días`;
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

export const RANGES = [
  { key: "7d", label: "7 días", days: 7 },
  { key: "30d", label: "30 días", days: 30 },
  { key: "3m", label: "3 meses", days: 90 },
  { key: "6m", label: "6 meses", days: 180 },
  { key: "1y", label: "1 año", days: 365 },
  { key: "all", label: "Todo", days: 3650 },
] as const;

export type RangeKey = (typeof RANGES)[number]["key"];

export const AI_LIMITS = {
  routinesPerWeek: 3,
  reviewsPerWeek: 1,
  chatPerDay: 10,
} as const;
