"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Scale, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  getBodyMeasurements,
  BODY_PARTS,
  symmetryDiffPct,
  symmetryLevel,
  waistHipRatio,
  waistHeightRatio,
  getLastMeasurement,
} from "@/lib/symmetry";
import { GlassCard, SectionTitle } from "@/components/glass";

type SymmetryAnalysisProps = {
  userId: string;
  heightCm?: number | null;
};

export function SymmetryAnalysis({ userId, heightCm }: SymmetryAnalysisProps) {
  const { data: measurements } = useQuery({
    queryKey: ["body-measurements", userId],
    queryFn: async () => getBodyMeasurements(userId),
  });

  const rows = measurements ?? [];

  const pairs: Array<{
    label: string;
    left: string;
    right: string;
  }> = [
    { label: "Brazo", left: "brazo_izquierdo", right: "brazo_derecho" },
    { label: "Antebrazo", left: "antebrazo_izquierdo", right: "antebrazo_derecho" },
    { label: "Muslo", left: "muslo_izquierdo", right: "muslo_derecho" },
    { label: "Pantorrilla", left: "pantorrilla_izquierda", right: "pantorrilla_derecha" },
  ];

  const pairResults = pairs
    .map((p) => {
      const leftRow = rows.find((r) => r.part === p.left);
      const rightRow = rows.find((r) => r.part === p.right);
      if (!leftRow || !rightRow) return null;
      const diff = symmetryDiffPct(Number(leftRow.value_cm), Number(rightRow.value_cm));
      return {
        label: p.label,
        left: Number(leftRow.value_cm),
        right: Number(rightRow.value_cm),
        diffPct: diff,
        level: symmetryLevel(diff),
      };
    })
    .filter(Boolean) as Array<{
    label: string;
    left: number;
    right: number;
    diffPct: number;
    level: string;
  }>;

  const waistRow = rows.find((r) => r.part === "cintura");
  const hipRow = rows.find((r) => r.part === "cadera");
  const whr =
    waistRow && hipRow ? waistHipRatio(Number(waistRow.value_cm), Number(hipRow.value_cm)) : null;
  const whtR = waistRow && heightCm ? waistHeightRatio(Number(waistRow.value_cm), heightCm) : null;

  if (rows.length === 0) {
    return (
      <GlassCard className="p-8 text-center">
        <Scale className="mb-2 size-8 text-muted-foreground mx-auto" />
        <p className="text-sm text-muted-foreground">
          Registra medidas para ver el análisis de simetría y proporciones.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-4 space-y-4">
      <SectionTitle>Simetría lado a lado</SectionTitle>
      {pairResults.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          Mide ambos lados (izquierdo y derecho) para comparar.
        </p>
      ) : (
        <div className="space-y-2">
          {pairResults.map((r) => (
            <div
              key={r.label}
              className="flex items-center justify-between p-2 rounded-xl bg-muted/40"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {r.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  Izq {r.left} cm · Der {r.right} cm
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-sm font-bold ${r.diffPct <= 5 ? "text-primary" : "text-rival"}`}
                >
                  {r.diffPct}% diff
                </p>
                <p className="text-[0.55rem] text-muted-foreground">{r.level}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <SectionTitle>Proporciones</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {whr != null ? (
          <div className="p-3 rounded-xl bg-muted/40">
            <p className="text-[0.55rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Cintura / Cadera
            </p>
            <p className="text-lg font-bold">{whr}</p>
            <p className="text-xs text-muted-foreground">
              {whr > 0.9 ? "Riesgo elevado" : "Dentro de rango saludable"}
            </p>
          </div>
        ) : null}
        {whtR != null ? (
          <div className="p-3 rounded-xl bg-muted/40">
            <p className="text-[0.55rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Cintura / Estatura
            </p>
            <p className="text-lg font-bold">{whtR}</p>
            <p className="text-xs text-muted-foreground">
              {whtR > 0.5 ? "Sobre el umbral" : "Por debajo del umbral"}
            </p>
          </div>
        ) : null}
      </div>

      {pairResults.some((r) => r.diffPct > 10) && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rival/10 text-rival-foreground border border-rival/30">
          <AlertTriangle className="size-4" />
          <p className="text-sm">
            Algunas diferencias superan el 10%. Considera trabajar el lado más débil.
          </p>
        </div>
      )}
    </GlassCard>
  );
}
