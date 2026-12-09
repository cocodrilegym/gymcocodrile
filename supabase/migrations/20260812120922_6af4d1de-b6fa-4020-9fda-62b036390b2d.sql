-- ========== helpers ==========
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ========== profiles ==========
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Atleta',
  avatar_url text,
  birth_date date,
  sex text,
  height_cm numeric,
  weight_kg numeric,
  goal text,
  experience text,
  days_per_week int DEFAULT 4,
  session_minutes int DEFAULT 60,
  equipment text[] NOT NULL DEFAULT ARRAY['gimnasio completo'],
  avoid_exercises text[] NOT NULL DEFAULT '{}',
  priority_muscles text[] NOT NULL DEFAULT '{}',
  xp int NOT NULL DEFAULT 0,
  streak_days int NOT NULL DEFAULT 0,
  last_workout_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== friendships ==========
CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requester_id, addressee_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_friend_updated BEFORE UPDATE ON public.friendships FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.are_friends(_a uuid, _b uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _a = _b OR EXISTS (
    SELECT 1 FROM public.friendships f
    WHERE f.status = 'accepted'
      AND ((f.requester_id = _a AND f.addressee_id = _b)
        OR (f.requester_id = _b AND f.addressee_id = _a))
  );
$$;

CREATE POLICY "profiles_select_self_or_friend" ON public.profiles FOR SELECT TO authenticated
  USING (public.are_friends(auth.uid(), id));
CREATE POLICY "profiles_insert_self" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_self" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "friend_select" ON public.friendships FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);
CREATE POLICY "friend_insert" ON public.friendships FOR INSERT TO authenticated WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "friend_update" ON public.friendships FOR UPDATE TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id)
  WITH CHECK (auth.uid() = requester_id OR auth.uid() = addressee_id);
CREATE POLICY "friend_delete" ON public.friendships FOR DELETE TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

-- ========== exercises ==========
CREATE TABLE public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  muscle text NOT NULL,
  equipment text NOT NULL DEFAULT 'Máquina',
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises TO authenticated;
GRANT ALL ON public.exercises TO service_role;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ex_select" ON public.exercises FOR SELECT TO authenticated USING (owner_id IS NULL OR owner_id = auth.uid());
CREATE POLICY "ex_insert" ON public.exercises FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "ex_update" ON public.exercises FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "ex_delete" ON public.exercises FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- ========== routines ==========
CREATE TABLE public.routines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  notes text,
  source text NOT NULL DEFAULT 'manual',
  day_index int,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.routines TO authenticated;
GRANT ALL ON public.routines TO service_role;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rt_all" ON public.routines FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER trg_rt_updated BEFORE UPDATE ON public.routines FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.routine_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_id uuid NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id uuid REFERENCES public.exercises(id) ON DELETE SET NULL,
  exercise_name text NOT NULL,
  position int NOT NULL DEFAULT 0,
  target_sets int NOT NULL DEFAULT 3,
  target_reps text NOT NULL DEFAULT '8-12',
  target_weight numeric,
  rest_seconds int NOT NULL DEFAULT 90,
  reason text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.routine_exercises TO authenticated;
GRANT ALL ON public.routine_exercises TO service_role;
ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rte_all" ON public.routine_exercises FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== workouts ==========
CREATE TABLE public.workouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  routine_id uuid REFERENCES public.routines(id) ON DELETE SET NULL,
  name text NOT NULL DEFAULT 'Entrenamiento',
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  duration_seconds int,
  total_volume numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workouts TO authenticated;
GRANT ALL ON public.workouts TO service_role;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wo_select" ON public.workouts FOR SELECT TO authenticated USING (public.are_friends(auth.uid(), user_id));
CREATE POLICY "wo_insert" ON public.workouts FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "wo_update" ON public.workouts FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "wo_delete" ON public.workouts FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id uuid NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id uuid REFERENCES public.exercises(id) ON DELETE SET NULL,
  exercise_name text NOT NULL,
  muscle text,
  set_index int NOT NULL DEFAULT 1,
  weight numeric NOT NULL DEFAULT 0,
  reps int NOT NULL DEFAULT 0,
  rir int,
  rpe numeric,
  to_failure boolean NOT NULL DEFAULT false,
  rest_seconds int,
  notes text,
  completed boolean NOT NULL DEFAULT true,
  performed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sets TO authenticated;
GRANT ALL ON public.workout_sets TO service_role;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws_select" ON public.workout_sets FOR SELECT TO authenticated USING (public.are_friends(auth.uid(), user_id));
CREATE POLICY "ws_insert" ON public.workout_sets FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "ws_update" ON public.workout_sets FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "ws_delete" ON public.workout_sets FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ========== personal records ==========
CREATE TABLE public.personal_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_name text NOT NULL,
  weight numeric NOT NULL,
  reps int NOT NULL,
  estimated_1rm numeric NOT NULL DEFAULT 0,
  previous_weight numeric,
  previous_reps int,
  achieved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, exercise_name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_records TO authenticated;
GRANT ALL ON public.personal_records TO service_role;
ALTER TABLE public.personal_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pr_select" ON public.personal_records FOR SELECT TO authenticated USING (public.are_friends(auth.uid(), user_id));
CREATE POLICY "pr_insert" ON public.personal_records FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "pr_update" ON public.personal_records FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "pr_delete" ON public.personal_records FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ========== body tracking ==========
CREATE TABLE public.body_weight (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg numeric NOT NULL,
  measured_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_weight TO authenticated;
GRANT ALL ON public.body_weight TO service_role;
ALTER TABLE public.body_weight ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bw_all" ON public.body_weight FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.body_measurements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  part text NOT NULL,
  value_cm numeric NOT NULL,
  measured_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_measurements TO authenticated;
GRANT ALL ON public.body_measurements TO service_role;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bm_all" ON public.body_measurements FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.progress_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  caption text,
  taken_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.progress_photos TO authenticated;
GRANT ALL ON public.progress_photos TO service_role;
ALTER TABLE public.progress_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pp_all" ON public.progress_photos FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== challenges ==========
CREATE TABLE public.challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opponent_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL DEFAULT 'volume',
  exercise_name text,
  target_value numeric,
  starts_on date NOT NULL DEFAULT current_date,
  ends_on date NOT NULL DEFAULT (current_date + 7),
  status text NOT NULL DEFAULT 'active',
  winner_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.challenges TO authenticated;
GRANT ALL ON public.challenges TO service_role;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ch_select" ON public.challenges FOR SELECT TO authenticated USING (auth.uid() = creator_id OR auth.uid() = opponent_id);
CREATE POLICY "ch_insert" ON public.challenges FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "ch_update" ON public.challenges FOR UPDATE TO authenticated USING (auth.uid() = creator_id OR auth.uid() = opponent_id) WITH CHECK (auth.uid() = creator_id OR auth.uid() = opponent_id);
CREATE POLICY "ch_delete" ON public.challenges FOR DELETE TO authenticated USING (auth.uid() = creator_id);
CREATE TRIGGER trg_ch_updated BEFORE UPDATE ON public.challenges FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== xp / achievements / notifications ==========
CREATE TABLE public.xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount int NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.xp_events TO authenticated;
GRANT ALL ON public.xp_events TO service_role;
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "xp_select" ON public.xp_events FOR SELECT TO authenticated USING (public.are_friends(auth.uid(), user_id));
CREATE POLICY "xp_insert" ON public.xp_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.achievements TO authenticated;
GRANT ALL ON public.achievements TO service_role;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ac_select" ON public.achievements FOR SELECT TO authenticated USING (public.are_friends(auth.uid(), user_id));
CREATE POLICY "ac_insert" ON public.achievements FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "nt_select" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "nt_insert" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "nt_update" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "nt_delete" ON public.notifications FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ========== AI ==========
CREATE TABLE public.ai_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  prompt_summary text,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_generations TO authenticated;
GRANT ALL ON public.ai_generations TO service_role;
ALTER TABLE public.ai_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aig_all" ON public.ai_generations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.ai_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scope text NOT NULL,
  exercise_name text,
  message text NOT NULL,
  suggested_weight numeric,
  applied boolean NOT NULL DEFAULT false,
  dismissed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_recommendations TO authenticated;
GRANT ALL ON public.ai_recommendations TO service_role;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "air_all" ON public.ai_recommendations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== auto profile on signup ==========
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1), 'Atleta'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========== indexes ==========
CREATE INDEX idx_sets_user_ex ON public.workout_sets (user_id, exercise_name, performed_at DESC);
CREATE INDEX idx_workouts_user ON public.workouts (user_id, started_at DESC);
CREATE INDEX idx_bw_user ON public.body_weight (user_id, measured_on DESC);

-- ========== global exercise library ==========
INSERT INTO public.exercises (owner_id, name, muscle, equipment, description) VALUES
(NULL,'Press banca','Pecho','Barra','Press horizontal con barra, el básico de empuje.'),
(NULL,'Press inclinado con mancuernas','Pecho','Mancuernas','Empuje inclinado 30° para pecho superior.'),
(NULL,'Aperturas en polea','Pecho','Polea','Aislamiento de pecho con tensión constante.'),
(NULL,'Fondos en paralelas','Pecho','Peso corporal','Empuje vertical para pecho inferior y tríceps.'),
(NULL,'Press de pecho en máquina','Pecho','Máquina','Empuje guiado, seguro para alta intensidad.'),
(NULL,'Jalón al pecho','Espalda','Polea','Dominada guiada, dorsal ancho.'),
(NULL,'Remo en polea baja','Espalda','Polea','Remo horizontal para espesor de espalda.'),
(NULL,'Remo con barra','Espalda','Barra','Remo inclinado, gran carga total.'),
(NULL,'Pull over en polea','Espalda','Polea','Aislamiento de dorsal en extensión.'),
(NULL,'Dominadas','Espalda','Peso corporal','Tracción vertical con peso corporal.'),
(NULL,'Peso muerto','Espalda','Barra','Cadena posterior completa.'),
(NULL,'Press militar','Hombros','Barra','Empuje vertical para deltoides anterior.'),
(NULL,'Elevaciones laterales','Hombros','Mancuernas','Aislamiento del deltoides medio.'),
(NULL,'Posterior en polea','Hombros','Polea','Deltoides posterior con tensión constante.'),
(NULL,'Press Arnold','Hombros','Mancuernas','Empuje con rotación para todo el hombro.'),
(NULL,'Curl con barra','Bíceps','Barra','Flexión de codo con máxima carga.'),
(NULL,'Curl martillo','Bíceps','Mancuernas','Braquial y braquiorradial.'),
(NULL,'Curl inclinado','Bíceps','Mancuernas','Bíceps en estiramiento.'),
(NULL,'Curl predicador','Bíceps','Máquina','Aislamiento estricto del bíceps.'),
(NULL,'Extensión en polea','Tríceps','Polea','Extensión de codo con cuerda o barra.'),
(NULL,'Press francés','Tríceps','Barra','Tríceps en estiramiento.'),
(NULL,'Fondos en máquina','Tríceps','Máquina','Extensión guiada de tríceps.'),
(NULL,'Sentadilla','Piernas','Barra','Rey de los ejercicios de pierna.'),
(NULL,'Prensa','Piernas','Máquina','Empuje de pierna con alta carga.'),
(NULL,'Extensión de cuádriceps','Piernas','Máquina','Aislamiento de cuádriceps.'),
(NULL,'Curl femoral','Piernas','Máquina','Aislamiento de isquiotibiales.'),
(NULL,'Zancadas','Piernas','Mancuernas','Unilateral para pierna completa.'),
(NULL,'Elevación de gemelos','Piernas','Máquina','Gemelo y sóleo.'),
(NULL,'Hip thrust','Glúteos','Barra','Extensión de cadera cargada.'),
(NULL,'Patada de glúteo en polea','Glúteos','Polea','Aislamiento unilateral de glúteo.'),
(NULL,'Peso muerto rumano','Glúteos','Barra','Bisagra de cadera, glúteo e isquios.'),
(NULL,'Crunch en polea','Abdomen','Polea','Flexión de tronco cargada.'),
(NULL,'Elevación de piernas','Abdomen','Peso corporal','Abdomen inferior.'),
(NULL,'Plancha','Abdomen','Peso corporal','Isométrico de core.'),
(NULL,'Curl de muñeca','Antebrazo','Mancuernas','Flexores del antebrazo.'),
(NULL,'Paseo del granjero','Antebrazo','Mancuernas','Agarre y estabilidad.');