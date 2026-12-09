"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Scale } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { logBodyWeight, getLastWeight, type BodyWeightRow } from "@/lib/symmetry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard, StatTile } from "@/components/glass";
import { toast } from "sonner";

type BodyWeightFormProps = {
  userId: string;
  onWeightChange?: () => void;
};

export function BodyWeightForm({ userId, onWeightChange }: BodyWeightFormProps) {
  const qc = useQueryClient();
  const [weight, setWeight] = useState("");

  async function save() {
    const v = Number(weight.replace(",", "."));
    if (!Number.isFinite(v) || v <= 0) {
      toast.error("Ingresa un peso válido en kg");
      return;
    }
    try {
      const today = new Date().toISOString().slice(0, 10);
      await logBodyWeight({ userId, weightKg: v, measuredOn: today });
      setWeight("");
      void qc.invalidateQueries({ queryKey: ["body-weight", userId] });
      void onWeightChange?.();
      toast.success(`Peso registrado: ${v} kg`);
    } catch (e) {
      toast.error("No se pudo guardar el peso");
    }
  }

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Peso corporal
          </p>
          <p className="text-lg font-bold">{weight ? `${weight.replace(".", ",")} kg` : "—"}</p>
        </div>
        <Scale className="size-5 text-primary" />
      </div>

      <div className="flex gap-2">
        <Input
          type="number"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="kg"
          className="h-10 rounded-xl flex-1"
        />
        <Button size="sm" onClick={save} disabled={!weight.trim()}>
          Guardar
        </Button>
      </div>

      <div className="mt-3 text-[0.55rem] text-muted-foreground">
        El peso se guarda con la fecha de hoy. Se usará para el gráfico de evolución.
      </div>
    </GlassCard>
  );
}
