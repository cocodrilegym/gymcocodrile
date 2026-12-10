# Camino a móvil (PWA → Capacitor)

La app **ya es una PWA instalable**: manifiesto, iconos y service worker
(`public/manifest.webmanifest`, `public/sw.js`, `src/lib/pwa.ts`). Desde el móvil
se puede "Añadir a pantalla de inicio" en Chrome/Android o Safari/iOS y funciona
sin conexión (los datos se encolan en `localStorage` y se sincronizan al volver
la red).

Cuando haga falta publicar en App Store / Play Store, el mismo build se empaqueta
con **Capacitor** sin reescribir la app.

## Requisitos

- Node 20+ / Bun
- Android: Android Studio + JDK 17
- iOS: macOS + Xcode 15+

## 1. Compilar el build estático

```sh
# Windows PowerShell
$env:BUILD_STATIC_SPA="1"
$env:APP_BASE_PATH="/"
bun run build
```

Salida: `.output/public` (es el `webDir` de `capacitor.config.ts`).

## 2. Instalar Capacitor en el proyecto nativo

```sh
bun add @capacitor/core
bun add -d @capacitor/cli

npx cap init "GYM BATTLE" com.gymbattle.app --web-dir .output/public
npx cap add android     # crea la carpeta android/
npx cap add ios         # solo en macOS
npx cap sync
```

## 3. Abrir y ejecutar

```sh
npx cap open android
npx cap open ios
```

Cada vez que cambie el frontend:

```sh
bun run build && npx cap sync
```

## 4. Plugins recomendados (opcionales)

| Necesidad               | Plugin                            | Estado en web                       |
| ----------------------- | --------------------------------- | ----------------------------------- |
| Vibración/hápticos      | `@capacitor/haptics`              | Ya funciona con `navigator.vibrate` |
| Compartir               | `@capacitor/share`                | Ya funciona con Web Share API       |
| Pantalla siempre activa | `@capacitor-community/keep-awake` | Ya funciona con Screen Wake Lock    |
| Notificaciones push     | `@capacitor/push-notifications`   | Pendiente                           |
| Salud / podómetro       | `@capacitor-community/health`     | Pendiente                           |

La app nunca llama a estas APIs directamente: usa `src/lib/platform.ts`
(`haptic`, `shareContent`, `keepScreenAwake`, `isNative`), así que activar el
plugin nativo no obliga a tocar la UI.

## 5. Limitaciones que hay que resolver antes de publicar en tiendas

1. **Server functions.** `src/lib/coach.functions.ts` necesita un servidor. En el
   build estático la pantalla de Entrenador IA cae automáticamente al generador
   local (`src/lib/coach-local.ts`). Si quieres IA real en el móvil, despliega
   las funciones en Supabase Edge Functions y llama a esa API.
2. **OAuth de Google.** Hay que añadir los esquemas `com.gymbattle.app://` en
   Supabase → Authentication → URL Configuration.
3. **Fotos de progreso.** En nativo conviene usar `@capacitor/camera` en lugar
   del `<input type="file">`.
4. **Iconos y splash.** `public/icons` genera la versión web; para nativo usa
   `@capacitor/assets` con los mismos PNG (192/512/1024).

## 6. Checklist antes de subir a la tienda

- [ ] `bun run lint`, `bunx tsc --noEmit`, `bun run test` en verde
- [ ] Build estático compilado con las claves públicas correctas
- [ ] `applicationId` y firma (keystore) configurados en `android/app/build.gradle`
- [ ] Política de privacidad publicada (Supabase guarda datos de salud)
- [ ] Capturas y descripción en Play Console / App Store Connect
