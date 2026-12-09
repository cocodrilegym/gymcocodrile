-- ========== Nutrición MVP ==========

-- ========== foods (base de alimentos) ==========
CREATE TABLE public.foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  brand text,
  category text NOT NULL DEFAULT 'otro',
  kcal_per_100g numeric NOT NULL DEFAULT 0,
  protein_g_per_100g numeric NOT NULL DEFAULT 0,
  carbs_g_per_100g numeric NOT NULL DEFAULT 0,
  fat_g_per_100g numeric NOT NULL DEFAULT 0,
  fiber_g_per_100g numeric NOT NULL DEFAULT 0,
  sugar_g_per_100g numeric NOT NULL DEFAULT 0,
  sodium_mg_per_100g numeric NOT NULL DEFAULT 0,
  barcode text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.foods TO authenticated;
GRANT ALL ON public.foods TO service_role;
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_foods_updated BEFORE UPDATE ON public.foods FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "foods_select_public_or_own" ON public.foods FOR SELECT TO authenticated
  USING (owner_id IS NULL OR owner_id = auth.uid());
CREATE POLICY "foods_insert_own" ON public.foods FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());
CREATE POLICY "foods_update_own" ON public.foods FOR UPDATE TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "foods_delete_own" ON public.foods FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

-- ========== meals (comidas registradas) ==========
CREATE TABLE public.meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_type text NOT NULL CHECK (meal_type IN ('desayuno', 'almuerzo', 'cena', 'merienda')),
  consumed_on date NOT NULL DEFAULT current_date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meals TO authenticated;
GRANT ALL ON public.meals TO service_role;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_meals_updated BEFORE UPDATE ON public.meals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "meals_all_own" ON public.meals FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== meal_items (items de una comida) ==========
CREATE TABLE public.meal_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id uuid NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
  food_id uuid REFERENCES public.foods(id) ON DELETE SET NULL,
  food_name text NOT NULL,
  quantity_g numeric NOT NULL DEFAULT 100,
  kcal numeric NOT NULL DEFAULT 0,
  protein_g numeric NOT NULL DEFAULT 0,
  carbs_g numeric NOT NULL DEFAULT 0,
  fat_g numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_items TO authenticated;
GRANT ALL ON public.meal_items TO service_role;
ALTER TABLE public.meal_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "meal_items_all_own" ON public.meal_items FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.meals m
      WHERE m.id = meal_items.meal_id AND m.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.meals m
      WHERE m.id = meal_items.meal_id AND m.user_id = auth.uid()
    )
  );

-- ========== water_intake (registro de agua) ==========
CREATE TABLE public.water_intake (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_ml numeric NOT NULL DEFAULT 250,
  consumed_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.water_intake TO authenticated;
GRANT ALL ON public.water_intake TO service_role;
ALTER TABLE public.water_intake ENABLE ROW LEVEL SECURITY;
CREATE POLICY "water_all_own" ON public.water_intake FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== nutrition_goals (objetivos de nutrición) ==========
CREATE TABLE public.nutrition_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_kcal numeric NOT NULL DEFAULT 2000,
  target_protein_g numeric NOT NULL DEFAULT 120,
  target_carbs_g numeric NOT NULL DEFAULT 200,
  target_fat_g numeric NOT NULL DEFAULT 65,
  target_water_ml numeric NOT NULL DEFAULT 2500,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nutrition_goals TO authenticated;
GRANT ALL ON public.nutrition_goals TO service_role;
ALTER TABLE public.nutrition_goals ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_nutrition_goals_updated BEFORE UPDATE ON public.nutrition_goals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "goals_all_own" ON public.nutrition_goals FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== indexes ==========
CREATE INDEX idx_foods_owner ON public.foods (owner_id, name);
CREATE INDEX idx_meals_user_date ON public.meals (user_id, consumed_on DESC);
CREATE INDEX idx_meal_items_meal ON public.meal_items (meal_id);
CREATE INDEX idx_water_user_date ON public.water_intake (user_id, consumed_on DESC);

-- ========== alimentos de referencia (públicos, owner_id NULL) ==========
INSERT INTO public.foods (owner_id, name, brand, category, kcal_per_100g, protein_g_per_100g, carbs_g_per_100g, fat_g_per_100g, fiber_g_per_100g, sugar_g_per_100g, sodium_mg_per_100g) VALUES
(NULL, 'Pechuga de pollo a la plancha', NULL, 'proteína', 165, 31, 0, 3.6, 0, 0, 74),
(NULL, 'Huevo cocido', NULL, 'proteína', 155, 13, 1.1, 11, 0, 1.1, 124),
(NULL, 'Arroz blanco cocido', NULL, 'carbohidrato', 130, 2.7, 28, 0.3, 0.4, 0.1, 1),
(NULL, 'Avena en copos', NULL, 'carbohidrato', 389, 16.9, 66, 6.9, 10.6, 0, 6),
(NULL, 'Plátano', NULL, 'fruta', 89, 1.1, 23, 0.3, 2.6, 12, 1),
(NULL, 'Manzana', NULL, 'fruta', 52, 0.3, 14, 0.2, 2.4, 10, 1),
(NULL, 'Brócoli al vapor', NULL, 'verdura', 55, 3.7, 11, 0.6, 3.3, 1.7, 33),
(NULL, 'Aguacate', NULL, 'grasa saludable', 160, 2, 9, 15, 7, 0.7, 7),
(NULL, 'Leche entera', NULL, 'lácteo', 61, 3.2, 4.8, 3.3, 0, 5, 44),
(NULL, 'Yogur griego natural', NULL, 'lácteo', 59, 10, 3.6, 0.4, 0, 3.2, 36),
(NULL, 'Salmón a la plancha', NULL, 'proteína', 206, 22, 0, 13, 0, 0, 61),
(NULL, 'Atún en lata al natural', NULL, 'proteína', 116, 25, 0, 1, 0, 0, 383),
(NULL, 'Pasta integral cocida', NULL, 'carbohidrato', 124, 5, 25, 1.1, 3.9, 0.7, 6),
(NULL, 'Patata cocida', NULL, 'carbohidrato', 87, 1.9, 20, 0.1, 1.8, 0.9, 6),
(NULL, 'Almendras', NULL, 'grasa saludable', 579, 21, 22, 50, 12, 4, 1),
(NULL, 'Aceite de oliva', NULL, 'grasa saludable', 884, 0, 0, 100, 0, 0, 2),
(NULL, 'Pan integral', NULL, 'carbohidrato', 247, 13, 41, 3.2, 6, 5, 430),
(NULL, 'Queso fresco', NULL, 'lácteo', 98, 11, 3.4, 4.3, 0, 3.4, 364),
(NULL, 'Espinacas', NULL, 'verdura', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 79),
(NULL, 'Zanahoria', NULL, 'verdura', 41, 0.9, 10, 0.2, 2.8, 4.7, 69);
