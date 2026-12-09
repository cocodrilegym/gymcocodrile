import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { getExercises } from "@/lib/data";
import { MUSCLES } from "@/lib/gym";
import { Chip, GlassCard } from "@/components/glass";
import { Input } from "@/components/ui/input";

export type PickedExercise = {
  id: string | null;
  name: string;
  muscle: string | null;
};

export function ExercisePicker({
  onPick,
  selected,
}: {
  onPick: (exercise: PickedExercise) => void;
  selected?: string[];
}) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const { data } = useQuery({ queryKey: ["exercises"], queryFn: getExercises });

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter(
      (e) =>
        (!muscle || e.muscle === muscle) &&
        (!q ||
          e.name.toLowerCase().includes(q) ||
          (e.equipment ?? "").toLowerCase().includes(q)),
    );
  }, [data, query, muscle]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar ejercicio…"
          className="h-11 rounded-2xl pl-9"
        />
      </div>

      <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={muscle === null} onClick={() => setMuscle(null)}>
          Todos
        </Chip>
        {MUSCLES.map((m) => (
          <Chip key={m} active={muscle === m} onClick={() => setMuscle(m)}>
            {m}
          </Chip>
        ))}
      </div>

      <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pb-4">
        {list.map((e) => {
          const isSelected = selected?.includes(e.name);
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => onPick({ id: e.id, name: e.name, muscle: e.muscle })}
              className="w-full text-left"
            >
              <GlassCard
                className={`flex items-center justify-between p-3.5 transition-colors ${
                  isSelected ? "border-primary/50 bg-primary/10" : ""
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">{e.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.muscle}
                    {e.equipment ? ` · ${e.equipment}` : ""}
                  </p>
                </div>
                <span className="text-xs font-bold text-primary">
                  {isSelected ? "Añadido" : "Añadir"}
                </span>
              </GlassCard>
            </button>
          );
        })}
        {list.length === 0 ? (
          <p className="px-1 py-6 text-center text-sm text-muted-foreground">
            No hay ejercicios con ese filtro.
          </p>
        ) : null}
      </div>
    </div>
  );
}
