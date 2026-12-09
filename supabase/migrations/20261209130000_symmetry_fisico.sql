-- ========== Simetría y físico: asegurar columnas y bucket de fotos ==========

-- Asegurar columnas útiles en body_measurements (por si faltan en entornos previos)
ALTER TABLE public.body_measurements ADD COLUMN IF NOT EXISTS part text NOT NULL DEFAULT 'cintura';
ALTER TABLE public.body_measurements ADD COLUMN IF NOT EXISTS value_cm numeric NOT NULL DEFAULT 0;
ALTER TABLE public.body_measurements ADD COLUMN IF NOT EXISTS measured_on date NOT NULL DEFAULT current_date;

-- Índices para consultas rápidas de evolución
CREATE INDEX IF NOT EXISTS idx_body_measurements_user_part ON public.body_measurements (user_id, part, measured_on DESC);
CREATE INDEX IF NOT EXISTS idx_progress_photos_user ON public.progress_photos (user_id, taken_on DESC);

-- ========== Partes del cuerpo recomendadas ==========
-- Estas son las partes que el usuario puede medir: cuello, pecho, cintura, cadera,
-- brazo derecho, brazo izquierdo, muslo derecho, muslo izquierdo, pantorrilla derecha, pantorrilla izquierda.
-- Se almacenan como filas en body_measurements con el campo 'part'.
