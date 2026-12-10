/**
 * Configuración de Capacitor (cáscara nativa iOS/Android).
 *
 * La app web se compila en modo SPA estático dentro de `.output/public`, que es
 * exactamente lo que Capacitor empaqueta en el binario. Ver docs/MOVIL.md.
 *
 * No se importa el tipo de @capacitor/cli a propósito: el paquete solo se
 * instala cuando se va a compilar la app nativa, y así `tsc` sigue pasando en
 * un clon limpio del repositorio.
 */
const config = {
  appId: "com.gymbattle.app",
  appName: "GYM BATTLE",
  webDir: ".output/public",
  bundledWebRuntime: false,
  server: {
    androidScheme: "https",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: "#12141c",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#12141c",
    },
  },
};

export default config;
