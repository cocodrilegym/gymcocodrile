/* eslint-disable @typescript-eslint/no-explicit-any */
/* Las tablas de simetría/físico aún no están en el tipo Database auto-generado de Supabase. */
import { supabase } from "@/integrations/supabase/client";

export type BodyWeightRow = {
  id: string;
  user_id: string;
  weight_kg: number;
  measured_on: string;
  created_at: string;
};

export type BodyMeasurementRow = {
  id: string;
  user_id: string;
  part: string;
  value_cm: number;
  measured_on: string;
  created_at: string;
};

export type ProgressPhoto = {
  id: string;
  user_id: string;
  storage_path: string;
  caption: string | null;
  taken_on: string;
  created_at: string;
  url?: string;
};

/** Partes del cuerpo recomendadas para medir. */
export const BODY_PARTS: Array<{
  id: string;
  label: string;
  side: "center" | "left" | "right";
}> = [
  { id: "cuello", label: "Cuello", side: "center" },
  { id: "pecho", label: "Pecho", side: "center" },
  { id: "cintura", label: "Cintura", side: "center" },
  { id: "cadera", label: "Cadera", side: "center" },
  { id: "brazo_derecho", label: "Brazo derecho", side: "right" },
  { id: "brazo_izquierdo", label: "Brazo izquierdo", side: "left" },
  { id: "antebrazo_derecho", label: "Antebrazo derecho", side: "right" },
  { id: "antebrazo_izquierdo", label: "Antebrazo izquierdo", side: "left" },
  { id: "muslo_derecho", label: "Muslo derecho", side: "right" },
  { id: "muslo_izquierdo", label: "Muslo izquierdo", side: "left" },
  { id: "pantorrilla_derecha", label: "Pantorrilla derecha", side: "right" },
  { id: "pantorrilla_izquierda", label: "Pantorrilla izquierda", side: "left" },
];

/** Peso: obtener historial de un usuario. */
export async function getBodyWeightHistory(userId: string): Promise<BodyWeightRow[]> {
  const { data, error } = await (supabase
    .from("body_weight" as any)
    .select("*")
    .eq("user_id", userId)
    .order("measured_on", { ascending: true }) as any);
  if (error) throw error;
  return data as BodyWeightRow[];
}

/** Peso: registrar una medida. */
export async function logBodyWeight(input: {
  userId: string;
  weightKg: number;
  measuredOn: string;
}): Promise<BodyWeightRow> {
  const { data, error } = await (supabase
    .from("body_weight" as any)
    .insert({
      user_id: input.userId,
      weight_kg: input.weightKg,
      measured_on: input.measuredOn,
    })
    .select()
    .single() as any);
  if (error) throw error;
  return data as BodyWeightRow;
}

/** Medidas: obtener historial de un usuario. */
export async function getBodyMeasurements(userId: string): Promise<BodyMeasurementRow[]> {
  const { data, error } = await (supabase
    .from("body_measurements" as any)
    .select("*")
    .eq("user_id", userId)
    .order("measured_on", { ascending: true }) as any);
  if (error) throw error;
  return data as BodyMeasurementRow[];
}

/** Medidas: registrar una medida. */
export async function logBodyMeasurement(input: {
  userId: string;
  part: string;
  valueCm: number;
  measuredOn: string;
}): Promise<BodyMeasurementRow> {
  const { data, error } = await (supabase
    .from("body_measurements" as any)
    .insert({
      user_id: input.userId,
      part: input.part,
      value_cm: input.valueCm,
      measured_on: input.measuredOn,
    })
    .select()
    .single() as any);
  if (error) throw error;
  return data as BodyMeasurementRow;
}

/** Fotos: obtener historial de un usuario. */
export async function getProgressPhotos(userId: string): Promise<ProgressPhoto[]> {
  const { data, error } = await (supabase
    .from("progress_photos" as any)
    .select("*")
    .eq("user_id", userId)
    .order("taken_on", { ascending: true }) as any);
  if (error) throw error;
  return data as ProgressPhoto[];
}

/** Fotos: registrar una foto (la ruta de storage debe venir del cliente tras subir). */
export async function logProgressPhoto(input: {
  userId: string;
  storagePath: string;
  caption: string | null;
  takenOn: string;
}): Promise<ProgressPhoto> {
  const { data, error } = await (supabase
    .from("progress_photos" as any)
    .insert({
      user_id: input.userId,
      storage_path: input.storagePath,
      caption: input.caption,
      taken_on: input.takenOn,
    })
    .select()
    .single() as any);
  if (error) throw error;
  return data as ProgressPhoto;
}

/** Último peso registrado. */
export async function getLastWeight(userId: string): Promise<BodyWeightRow | undefined> {
  const rows = await getBodyWeightHistory(userId);
  return rows.length > 0 ? rows[rows.length - 1] : undefined;
}

/** Última medida de una parte del cuerpo. */
export async function getLastMeasurement(
  userId: string,
  part: string,
): Promise<BodyMeasurementRow | undefined> {
  const rows = await getBodyMeasurements(userId);
  const partRows = rows
    .filter((r) => r.part === part)
    .sort((a, b) => new Date(b.measured_on).getTime() - new Date(a.measured_on).getTime());
  return partRows.length > 0 ? partRows[0] : undefined;
}

/** Diferencia porcentual entre dos valores (simetría lado derecho vs izquierdo). */
export function symmetryDiffPct(left: number, right: number): number {
  const avg = (left + right) / 2;
  if (!avg || avg <= 0) return 0;
  return Math.round((Math.abs(left - right) / avg) * 100);
}

/** Clasifica el nivel de simetría. */
export function symmetryLevel(diffPct: number): string {
  if (diffPct <= 2) return "Excelente";
  if (diffPct <= 5) return "Buena";
  if (diffPct <= 10) return "Aceptable";
  return "Mejorable";
}

/** Proporción cintura/cadera (WHR). */
export function waistHipRatio(waistCm: number, hipCm: number): number {
  if (!hipCm || hipCm <= 0) return 0;
  return Math.round((waistCm / hipCm) * 100) / 100;
}

/** Proporción cintura/estatura (WHtR). */
export function waistHeightRatio(waistCm: number, heightCm: number): number {
  if (!heightCm || heightCm <= 0) return 0;
  return Math.round((waistCm / heightCm) * 100) / 100;
}
