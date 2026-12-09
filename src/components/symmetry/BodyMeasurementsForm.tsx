"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Ruler, ArrowLeftRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { logBodyMeasurement, getBodyMeasurements, BODY_PARTS } from "@/lib/symmetry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard, SectionTitle, Chip } from "@/components/glass";
import { toast } from "sonner";

type BodyMeasurementsFormProps = {
  userId: string;
  onChange?: () => void;
};

export function BodyMeasurementsForm({ userId, onChange }: BodyMeasurementsFormProps) {
  const qc = useQueryClient();
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [value, setValue] = useState("");

  async function save() {
    if (!selectedPart) return;
    const v = Number(value.replace(",", "."));
    if (!Number.isFinite(v) || v <= 0) {
      toast.error("Ingresa un valor válido en cm");
      return;
    }
    try {
      const today = new Date().toISOString().slice(0, 10);
      await logBodyMeasurement({
        userId,
        part: selectedPart,
        valueCm: v,
        measuredOn: today,
      });
      setValue("");
      void qc.invalidateQueries({ queryKey: ["body-measurements", userId] });
      void onChange?.();
      toast.success(`Medida de ${selectedPart} guardada`);
    } catch (e) {
      toast.error("No se pudo guardar la medida");
    }
  }

  return (
    <GlassCard className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Medidas corporales
          </p>
          <p className="text-lg font-bold">cm</p>
        </div>
        <Ruler className="size-5 text-primary" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {BODY_PARTS.map((part) => {
          const active = selectedPart === part.id;
          return (
            <Chip
              key={part.id}
              active={active}
              onClick={() => {
                setSelectedPart(active ? null : part.id);
                if (!active) setValue("");
              }}
            >
              {part.label}
            </Chip>
          );
        })}
      </div>

      {selectedPart && (
        <div className="flex gap-2">
          <Input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="cm"
            className="h-10 rounded-xl flex-1"
          />
          <Button size="sm" onClick={save} disabled={!value.trim()}>
            Guardar
          </Button>
        </div>
      )}

      <div className="mt-2 text-[0.55rem] text-muted-foreground">
        <ArrowLeftRight className="size-3.5 mr-1" />
        Mide los dos lados para comparar simetría en brazos y piernas.
      </div>
    </GlassCard>
  );
}
