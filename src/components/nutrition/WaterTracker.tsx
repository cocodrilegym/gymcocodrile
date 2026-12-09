"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/* Las tablas de nutrición aún no están en el tipo Database auto-generado de Supabase. */

import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Droplets, Plus, Minus, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { logWater, getWaterTotals, type WaterIntake } from "@/lib/nutrition";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/glass";
import { toast } from "sonner";

const QUICK_AMOUNTS = [250, 500, 750, 1000];

type WaterTrackerProps = {
  userId: string;
  dateIso: string;
  targetMl: number;
};

export function WaterTracker({ userId, dateIso, targetMl }: WaterTrackerProps) {
  const qc = useQueryClient();
  const [customAmount, setCustomAmount] = useState("");

  const { data: waterLogs } = useQuery({
    queryKey: ["water", userId, dateIso],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from("water_intake" as any)
        .select("*")
        .eq("user_id", userId)
        .eq("consumed_on", dateIso)
        .order("created_at", { ascending: false }) as any);
      if (error) throw error;
      return data as WaterIntake[];
    },
  });

  const totalMl = (waterLogs ?? []).reduce((t, r) => t + Number(r.amount_ml ?? 0), 0);
  const pct = targetMl > 0 ? Math.min(100, Math.round((totalMl / targetMl) * 100)) : 0;
  const completed = totalMl >= targetMl;

  async function addAmount(ml: number) {
    try {
      await logWater({ userId, amountMl: ml, consumedOn: dateIso });
      void qc.invalidateQueries({ queryKey: ["water", userId, dateIso] });
    } catch (e) {
      toast.error("No se pudo registrar el agua");
    }
  }

  async function addCustom() {
    const v = Number(customAmount.replace(",", "."));
    if (!Number.isFinite(v) || v <= 0) return;
    await addAmount(v);
    setCustomAmount("");
  }

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Agua del día
          </p>
          <p className="text-lg font-bold">
            {totalMl} ml / {targetMl} ml
          </p>
        </div>
        <div className="text-right">
          <p
            className={`text-2xl font-bold ${completed ? "text-primary" : "text-muted-foreground"}`}
          >
            {pct}%
          </p>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-muted/50 mb-3">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            completed ? "bg-primary" : "bg-accent"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {QUICK_AMOUNTS.map((ml) => (
          <Button
            key={ml}
            variant="outline"
            size="sm"
            onClick={() => addAmount(ml)}
            className="flex-1 h-9 px-2 text-xs"
          >
            {ml} ml
          </Button>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          type="number"
          value={customAmount}
          onChange={(e) => setCustomAmount(e.target.value)}
          placeholder="ml"
          className="h-9 rounded-xl flex-1"
        />
        <Button
          size="sm"
          onClick={addCustom}
          disabled={!customAmount.trim()}
          className="h-9 rounded-xl px-4"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      {completed && (
        <div className="mt-3 flex items-center gap-2 text-xs text-primary">
          <Check className="size-4" /> Objetivo de agua alcanzado
        </div>
      )}

      {(waterLogs ?? []).length > 0 && (
        <div className="mt-3 space-y-1">
          <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Historial hoy
          </p>
          {(waterLogs ?? []).map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-muted/30"
            >
              <span className="text-muted-foreground">{log.amount_ml} ml</span>
              <span className="text-[0.55rem] text-muted-foreground">
                {new Date(log.created_at).toLocaleTimeString("es-ES", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
