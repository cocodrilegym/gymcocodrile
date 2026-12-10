/**
 * Capa de plataforma.
 *
 * Toda la app usa estas funciones en vez de llamar directamente a APIs del
 * navegador. Hoy funcionan en web (Vibration, Web Share, Screen Wake Lock) y
 * mañana, dentro de una cáscara Capacitor/Expo, se sustituyen por sus plugins
 * sin tocar la UI ni la lógica de negocio.
 */

type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

function readCapacitor(): CapacitorGlobal | undefined {
  return (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export type PlatformName = "web" | "android" | "ios";

export function currentPlatform(): PlatformName {
  const cap = readCapacitor();
  if (cap?.isNativePlatform?.()) {
    return cap.getPlatform?.() === "ios" ? "ios" : "android";
  }
  return "web";
}

export const platform: PlatformName = currentPlatform();
export const isNative = platform !== "web";

/* ------------------------------------------------------------------ hápticos */

type HapticStyle = "light" | "medium" | "heavy";

const HAPTIC_MS: Record<HapticStyle, number> = { light: 15, medium: 30, heavy: 60 };

export async function haptic(style: HapticStyle = "light") {
  const cap = globalThis as {
    Capacitor?: CapacitorGlobal & {
      Plugins?: { Haptics?: { impact?: (o: unknown) => Promise<void> } };
    };
  };
  const plugin = cap.Capacitor?.Plugins?.Haptics;
  if (plugin?.impact) {
    try {
      await plugin.impact({
        style: style === "heavy" ? "HEAVY" : style === "medium" ? "MEDIUM" : "LIGHT",
      });
      return;
    } catch {
      /* cae al vibrador del navegador */
    }
  }
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate?.(HAPTIC_MS[style]);
    } catch {
      /* sin soporte */
    }
  }
}

/* ----------------------------------------------------------------- compartir */

export async function shareContent(payload: { title: string; text?: string; url?: string }) {
  const url = payload.url ?? (typeof window !== "undefined" ? window.location.href : undefined);
  if (typeof navigator !== "undefined" && "share" in navigator) {
    try {
      const shareData: ShareData = { title: payload.title };
      if (payload.text) shareData.text = payload.text;
      if (url) shareData.url = url;
      await navigator.share(shareData);
      return true;
    } catch {
      /* el usuario canceló o no está disponible */
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard && payload.text) {
    try {
      await navigator.clipboard.writeText(`${payload.text}${url ? ` ${url}` : ""}`);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/* --------------------------------------------------- mantener pantalla activa */

/** Evita que la pantalla se apague durante el entrenamiento. Devuelve un limpiador. */
export function keepScreenAwake(): () => void {
  type WakeLockSentinel = {
    release: () => Promise<void>;
    addEventListener: (e: string, cb: () => void) => void;
  };
  const wakeLock = (
    navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<WakeLockSentinel> } }
  ).wakeLock;

  if (!wakeLock || typeof document === "undefined") return () => {};

  let sentinel: WakeLockSentinel | null = null;
  let stopped = false;

  const acquire = async () => {
    if (stopped || document.visibilityState !== "visible") return;
    try {
      sentinel = await wakeLock.request("screen");
      sentinel.addEventListener("release", () => {
        sentinel = null;
      });
    } catch {
      /* el navegador puede denegarlo */
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") void acquire();
  };

  void acquire();
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", onVisibility);
    void sentinel?.release().catch(() => {});
    sentinel = null;
  };
}
