# GYM BATTLE

App de fitness todo-en-uno: registro de entrenamientos, batalla 1v1 con tu gym bro, entrenador IA, progreso, nutrición y físico.

**Demo pública:** https://cocodrilegym.github.io/gymcocodrile/
(instalable como app y funcional sin conexión)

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
  routes/            # Rutas de TanStack Router (auth, inicio, entrenar, sesion, nutricion, fisico, batalla, progreso, perfil, coach)
  components/        # UI (shadcn/ui) y componentes propios (glass, ExercisePicker, TabBar, nutrition/, symmetry/)
  lib/               # Lógica de negocio (data, gym, battle, session, nutrition, symmetry, offline, coach-local, pwa, platform)
  integrations/      # Clientes Supabase, middleware de auth, Lovable auth
public/
  manifest.webmanifest  # PWA
  sw.js                 # service worker (offline)
  icons/                # iconos generados por scripts/generate-icons.cjs
supabase/
  migrations/        # Migraciones SQL con RLS y políticas
drizzle/
  schema.ts          # Esquema Drizzle
  migrations/        # Migraciones de Drizzle (are_friends, invite_by_email, etc.)
tests/               # Pruebas de seguridad (Playwright, cuenta temporal)
docs/                # Despliegue y camino a móvil
.github/
  workflows/         # CI/CD (ci.yml), preview de PRs (preview.yml)
capacitor.config.ts  # Cáscara nativa (ver docs/MOVIL.md)
```

## PWA y modo offline

- `public/manifest.webmanifest` + iconos → instalable en Android/iOS.
- `public/sw.js` cachea el shell y los assets (nunca las llamadas a Supabase).
- `src/lib/offline.ts` encola las series en `localStorage` y las reenvía al volver la red.
- El registro del service worker vive en `src/lib/pwa.ts` y solo se activa en producción.
- `src/lib/platform.ts` abstrae hápticos, compartir y pantalla siempre activa: hoy con APIs web, mañana con plugins de Capacitor sin tocar la UI.

## Seguridad

- Todas las tablas de Supabase tienen **RLS** habilitado.
- La función `are_friends` es `SECURITY DEFINER` con `EXECUTE` concedido a `authenticated`.
- La política `nt_insert` en `notifications` solo permite insertar con `auth.uid() = user_id`.
- Nunca commits secretos: `.env` está en `.gitignore`.

## Despliegue

- `main` se mantiene estable y publica en GitHub Pages en cada push.
- `develop` es la rama de integración.
- CI/CD en `.github/workflows/ci.yml`: instalación, lint, formato, tests, type check y build; después build estático en modo SPA y despliegue.
- Previews de pull request en `.github/workflows/preview.yml`.
- Detalles en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md). Flujo de trabajo en [CONTRIBUTING.md](CONTRIBUTING.md).

## Fases

1. Fase 1: seguridad, calidad y CI ✅
2. Fase 2: nutrición MVP ✅
3. Fase 3: simetría y físico ✅
4. Fase 4: panel unificado ✅
5. Fase 5: despliegue público + PWA instalable + preview de PRs ✅
6. Fase 6: preparación móvil (Capacitor) ✅ — guía en [docs/MOVIL.md](docs/MOVIL.md)
