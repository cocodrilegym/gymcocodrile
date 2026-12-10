# Despliegue

## Entornos

| Rama                 | Entorno          | URL                                          |
| -------------------- | ---------------- | -------------------------------------------- |
| `main`               | Producción       | https://cocodrilegym.github.io/gymcocodrile/ |
| `develop`            | Integración (CI) | sin URL pública                              |
| `feature/*`, `fix/*` | Local            | `bun run dev`                                |

## Cómo se publica

`.github/workflows/ci.yml` hace dos cosas en cada push a `main`:

1. **ci**: lint, `prettier --check`, tests, `tsc --noEmit` y build.
2. **deploy** (solo si `ci` pasa): build **estático en modo SPA** con
   `BUILD_STATIC_SPA=1` y `APP_BASE_PATH=/gymcocodrile/`, renombra
   `.output/public/_shell.html` a `index.html`, lo copia a `404.html` (fallback
   para rutas profundas), añade `.nojekyll` y publica en GitHub Pages.

### Por qué SPA estático

TanStack Start genera por defecto un servidor (Nitro/Cloudflare) y GitHub Pages
solo sirve archivos estáticos. Con `spa: { enabled: true }` el build produce un
shell HTML + assets, y el router (`src/router.tsx`, con `basepath` tomado de
`import.meta.env.BASE_URL`) resuelve las rutas en el navegador.

Consecuencias:

- La app arranca sin SSR. Los datos llegan de Supabase desde el cliente (RLS).
- Las **server functions** no existen en producción. `Entrenador IA` usa el
  generador local (`src/lib/coach-local.ts`) como respaldo automático.
- Si más adelante quieres SSR/IA real, despliega el build normal (sin
  `BUILD_STATIC_SPA`) en Cloudflare Pages, Vercel o Netlify: no hay que cambiar
  código, solo la configuración del hosting.

## Variables de entorno

Cliente (públicas, seguras en el repo):

```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_SUPABASE_PROJECT_ID
```

Servidor (nunca en el repo — GitHub Secrets):

```
SUPABASE_SERVICE_ROLE_KEY
LOVABLE_API_KEY
```

## Previews de pull request

`.github/workflows/preview.yml` compila el sitio en cada PR y lo deja como
artefacto descargable (`preview-<sha>`), así se puede revisar el build real antes
de fusionar a `main`.

## Dominio propio (opcional)

1. Compra/usa un dominio y añade un `CNAME` en **Settings → Pages**.
2. Crea el registro `CNAME` en tu DNS apuntando a `<usuario>.github.io`.
3. Cambia `APP_BASE_PATH` a `/` en el workflow de deploy.

## Primer despliegue en un repo nuevo

1. Crear el repositorio (público para Pages gratis).
2. **Settings → Pages → Source: GitHub Actions**.
3. Push a `main`.
4. Añadir colaboradores en **Settings → Collaborators**.
