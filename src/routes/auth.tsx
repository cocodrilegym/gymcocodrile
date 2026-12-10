import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Dumbbell, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { GlassCard } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar en GYM BATTLE — Entrena. Progresa. Supéralo." },
      {
        name: "description",
        content:
          "Accede a GYM BATTLE para registrar tus entrenamientos, batir récords y competir con tu gym bro.",
      },
      { property: "og:title", content: "Entrar en GYM BATTLE" },
      {
        property: "og:description",
        content: "Tu entrenador con IA y tu competición privada, en una sola app.",
      },
    ],
  }),
  component: AuthPage,
});

const AUTH_ERRORS: Array<[string, string]> = [
  ["Invalid login credentials", "Correo o contraseña incorrectos"],
  ["Email not confirmed", "Confirma tu correo antes de entrar"],
  ["known to be weak", "Esa contraseña es demasiado fácil de adivinar"],
  ["User already registered", "Ese correo ya tiene cuenta. Entra con tu contraseña."],
  ["Email rate limit exceeded", "Has pedido muchos correos. Espera un poco e inténtalo otra vez."],
  ["invalid format", "Ese correo no tiene un formato válido"],
  ["less than 6 characters", "La contraseña necesita al menos 6 caracteres"],
  ["For more information", "No se ha podido continuar"],
];

function authErrorText(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const found = AUTH_ERRORS.find(([needle]) => raw.toLowerCase().includes(needle.toLowerCase()));
  return found ? found[1] : raw || "No se ha podido continuar";
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/inicio" });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data: signed, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
            data: { display_name: name || email.split("@")[0] },
          },
        });
        if (error) throw error;
        if (!signed.session) {
          toast("Revisa tu correo", {
            description: "Te hemos enviado un enlace para confirmar tu cuenta y poder entrar.",
          });
          return;
        }
        toast.success("Cuenta creada. ¡Bienvenido a la batalla!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) void navigate({ to: "/inicio" });
    } catch (error) {
      toast.error(authErrorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}`;
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: redirectTo });
      if (!result.error) {
        if (result.redirected) return;
        void navigate({ to: "/inicio" });
        return;
      }
    } catch {
      /* sin acceso al broker: se intenta el proveedor nativo de Supabase */
    }

    // Respaldo: OAuth directo de Supabase (funciona en cualquier dominio
    // siempre que Google esté habilitado en Authentication → Providers).
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) toast.error("Google no está configurado en este proyecto");
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-5 py-12">
      <div className="mx-auto w-full max-w-sm">
        <div className="animate-rise mb-8 text-center">
          <div className="glass-strong mx-auto mb-5 flex size-16 items-center justify-center rounded-3xl glow-primary">
            <Dumbbell className="size-8 text-primary" strokeWidth={2.4} />
          </div>
          <h1 className="numeric text-5xl font-extrabold">
            GYM<span className="text-primary">BATTLE</span>
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Entrena. Progresa. Supéralo.</p>
        </div>

        <GlassCard strong className="animate-rise p-6" style={{ animationDelay: "80ms" }}>
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-muted/40 p-1">
            {(["login", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-xl py-2 text-xs font-bold uppercase tracking-wider transition-all ${
                  mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {m === "login" ? "Entrar" : "Crear cuenta"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" ? (
              <div className="space-y-1.5">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre"
                  autoComplete="name"
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="email">Correo</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {mode === "login" ? "Entrar" : "Empezar"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[0.65rem] uppercase tracking-widest text-muted-foreground">
            <span className="h-px flex-1 bg-border" />o<span className="h-px flex-1 bg-border" />
          </div>

          <Button type="button" variant="secondary" size="lg" className="w-full" onClick={google}>
            Continuar con Google
          </Button>
        </GlassCard>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          App privada. Tus datos y tus fotos solo los ves tú y quien invites.
        </p>
      </div>
    </main>
  );
}
