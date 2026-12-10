/**
 * PWA helpers (install prompt + service worker).
 *
 * The service worker is only registered in production builds: during `vite dev`
 * it would cache stale modules and hide changes.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: InstallPromptEvent | null = null;
const promptListeners = new Set<(available: boolean) => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    promptListeners.forEach((listener) => listener(true));
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    promptListeners.forEach((listener) => listener(false));
  });
}

/** Registers the offline service worker (production only). */
export function registerServiceWorker() {
  if (!import.meta.env.PROD) return;
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const base = import.meta.env.BASE_URL;
  const register = () => {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch((error) => {
      console.warn("[pwa] no se pudo registrar el service worker", error);
    });
  };

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

export function canInstall() {
  return deferredPrompt !== null;
}

export function subscribeInstall(cb: (available: boolean) => void) {
  promptListeners.add(cb);
  cb(deferredPrompt !== null);
  return () => promptListeners.delete(cb);
}

/** Shows the native "add to home screen" prompt. */
export async function promptInstall() {
  if (!deferredPrompt) return false;
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  promptListeners.forEach((listener) => listener(false));
  return choice.outcome === "accepted";
}
