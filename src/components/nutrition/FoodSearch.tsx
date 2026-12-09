"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { searchFoods } from "@/lib/nutrition";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { GlassCard, Chip } from "@/components/glass";

type Food = {
  id: string;
  owner_id: string | null;
  name: string;
  brand: string | null;
  category: string;
  kcal_per_100g: number;
  protein_g_per_100g: number;
  carbs_g_per_100g: number;
  fat_g_per_100g: number;
};

type FoodSearchProps = {
  onAdd: (food: Food, quantityG: number) => void;
  selectedCategory?: string | null;
};

export function FoodSearch({ onAdd, selectedCategory }: FoodSearchProps) {
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [quantityG, setQuantityG] = useState(100);

  const { data: foods } = useQuery<Food[], Error>({
    queryKey: ["foods", query],
    queryFn: async () => {
      if (!query.trim()) return [];
      return searchFoods(query);
    },
  });

  useEffect(() => {
    setQuantityG(100);
  }, []);

  const list =
    foods?.filter((f) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q || f.name.toLowerCase().includes(q) || (f.brand ?? "").toLowerCase().includes(q);
      const matchesCategory = !selectedCategory || f.category === selectedCategory;
      return matchesQuery && matchesCategory;
    }) ?? [];

  const handleAdd = (food: Food) => {
    onAdd(food, quantityG);
    setPickerOpen(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar alimento…"
          className="h-11 rounded-2xl pl-9"
        />
      </div>

      <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={!selectedCategory} onClick={() => setQuery((q) => q)}>
          Todos
        </Chip>
        {["proteína", "carbohidrato", "grasa saludable", "fruta", "verdura", "lácteo"].map((c) => (
          <Chip key={c} active={selectedCategory === c} onClick={() => {}}>
            {c}
          </Chip>
        ))}
      </div>

      <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pb-2">
        {list.map((food) => (
          <GlassCard
            key={food.id}
            className="flex items-center justify-between p-2.5 cursor-pointer hover:bg-primary/5 transition-colors"
            onClick={() => handleAdd(food)}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">{food.name}</p>
              <p className="text-xs text-muted-foreground truncate">
                {food.brand ? `${food.brand} · ` : ""}
                {food.category} · {food.kcal_per_100g} kcal / 100 g
              </p>
            </div>
            <Plus className="size-4 text-primary" />
          </GlassCard>
        ))}
        {list.length === 0 && query.trim() !== "" ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            No se encontraron alimentos.
          </p>
        ) : null}
      </div>

      <Button
        variant="outline"
        className="w-full h-10 rounded-xl text-sm"
        onClick={() => setPickerOpen(true)}
      >
        <Plus className="size-4 mr-2" /> Buscar y añadir alimento
      </Button>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent side="bottom" className="glass-strong h-[75dvh] rounded-t-3xl border-border">
          <SheetHeader>
            <SheetTitle className="font-display">Añadir alimento</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-6 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Cantidad
              </p>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={quantityG}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isNaN(v) && v > 0) setQuantityG(v);
                  }}
                  placeholder="100"
                  className="h-10 rounded-xl w-24"
                />
                <span className="text-sm text-muted-foreground">g</span>
              </div>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar alimento…"
                className="h-10 rounded-xl pl-9"
              />
            </div>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-2">
              {list.map((food: Food) => {
                const kcal = Math.round((food.kcal_per_100g * quantityG) / 100);
                return (
                  <GlassCard
                    key={food.id}
                    className="flex items-center justify-between p-3 cursor-pointer hover:bg-primary/5 transition-colors"
                    onClick={() => handleAdd(food)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{food.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {food.category} · {kcal} kcal ({quantityG} g)
                      </p>
                    </div>
                    <Plus className="size-4 text-primary" />
                  </GlassCard>
                );
              })}
              {list.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                  No se encontraron alimentos.
                </p>
              ) : null}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
