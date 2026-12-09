# GYM BATTLE

App de fitness todo-en-uno: registro de entrenamientos, batalla 1v1 con tu gym bro, entrenador IA, progreso, nutrición y físico (en fases).

Stack: **TanStack Start + React 19 + TypeScript estricto + Tailwind CSS + Supabase (RLS)**.

## Requisitos

- Node.js 20+ o Bun
- Cuenta de Supabase con el proyecto conectado

## Instalación local

```sh
# Clonar el repositorio
git clone https://github.com/cocodrilegym/gymcocodrile.git
cd gymcocodrile

# Instalar dependencias
bun install

# Copiar variables de entorno
cp .env.example .env
# Editar .env con tus valores de Supabase (públicos del cliente)

# Ejecutar en desarrollo
bun run dev
```

## Variables de entorno

Copia `.env.example` a `.env`. Las variables `VITE_*` se inyectan en el cliente; las de servidor (`SUPABASE_SERVICE_ROLE_KEY`, `LOVABLE_API_KEY`) solo se usan en despliegue y deben configurarse en GitHub Secrets / Entornos, nunca en el código.

## Scripts disponibles

```sh
bun run dev        # servidor de desarrollo
bun run build      # build de producción
bun run preview    # preview local del build
bun run lint       # ESLint
bun run format     # Prettier (aplica formato)
bun run test       # Vitest (tests unitarios)
bunx tsc --noEmit  # chequeo de tipos TypeScript
```

## Estructura del proyecto

```
src/
  routes/            # Rutas de TanStack Router (auth, inicio, entrenar, sesion, batalla, progreso, perfil, coach)
  components/        # UI (shadcn/ui) y componentes propios (glass, ExercisePicker, TabBar)
  lib/               # Lógica de negocio (data, gym, battle, session, offline, validations)
  integrations/      # Clientes Supabase, middleware de auth, Lovable auth
supabase/
  migrations/        # Migraciones SQL con RLS y políticas
drizzle/
  schema.ts          # Esquema Drizzle
  migrations/        # Migraciones de Drizzle (are_friends, invite_by_email, etc.)
tests/               # Pruebas de seguridad (Playwright, cuenta temporal)
.github/
  workflows/         # CI/CD (lint, test, build)
```

## Seguridad

- Todas las tablas de Supabase tienen **RLS** habilitado.
- La función `are_friends` es `SECURITY DEFINER` con `EXECUTE` concedido a `authenticated`.
- La política `nt_insert` en `notifications` solo permite insertar con `auth.uid() = user_id`.
- Nunca commits secretos: `.env` está en `.gitignore`.

## Despliegue (solo desarrolladores)

- `main` se mantiene estable.
- `develop`/`staging` es la rama de pruebas.
- CI/CD en `.github/workflows/ci.yml`: instalación, lint, formato, tests, type check y build en cada push a `main` o `develop`, y en PRs.
- El despliegue a GitHub Pages se configura en Fase 5 (Settings → Pages / Environments).

## Próximas fases

1. Fase 1: seguridad, calidad y CI (hecha).
2. Fase 2: nutrición MVP.
3. Fase 3: simetría y físico.
4. Fase 4: panel unificado.
5. Fase 5: despliegue por GitHub Pages para desarrolladores.
6. Fase 6: camino a móvil (Capacitor / Expo) sin builds aún.
