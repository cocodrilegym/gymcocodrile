import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Chip, GlassCard, SectionTitle, StatTile } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getProfile } from "@/lib/data";
import { profileFormSchema } from "@/lib/validations";
import { EQUIPMENT, EXPERIENCE, GOALS, levelFor } from "@/lib/gym";
import { promptInstall } from "@/lib/pwa";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil — GYM BATTLE" },
      { name: "description", content: "Tus datos, objetivos, material disponible y nivel." },
      { property: "og:title", content: "Perfil — GYM BATTLE" },
      { property: "og:description", content: "Configura objetivos, material y experiencia." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    display_name: "",
    weight_kg: "",
    height_cm: "",
    goal: GOALS[0] as string,
    experience: EXPERIENCE[1] as string,
    equipment: [] as string[],
  });

  const { data } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      return getProfile(auth.user!.id);
    },
  });

  useEffect(() => {
    if (!data) return;
    setForm({
      display_name: data.display_name ?? "",
      weight_kg: data.weight_kg ? String(data.weight_kg) : "",
      height_cm: data.height_cm ? String(data.height_cm) : "",
      goal: data.goal ?? GOALS[0],
      experience: data.experience ?? EXPERIENCE[1],
      equipment: data.equipment ?? [],
    });
  }, [data]);

  const level = levelFor(data?.xp ?? 0);

  async function save() {
    const parsed = profileFormSchema.safeParse(form);
    if (!parsed.success) {
      toast.error("Revisa los datos del perfil");
      return;
    }
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return;
    const values = parsed.data;
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: values.display_name,
        weight_kg: values.weight_kg,
        height_cm: values.height_cm,
        goal: values.goal,
        experience: values.experience,
        equipment: values.equipment,
      })
      .eq("id", auth.user.id);
    if (error) {
      toast.error("No se pudo guardar", { description: error.message });
      return;
    }
    if (values.weight_kg != null) {
      await supabase.from("body_weight").insert({
        user_id: auth.user.id,
        weight_kg: values.weight_kg,
      });
    }
    void qc.invalidateQueries();
    toast.success("Perfil actualizado");
  }

  async function signOut() {
    await supabase.auth.signOut();
    void navigate({ to: "/auth" });
  }

  async function install() {
    const accepted = await promptInstall();
    if (accepted) toast.success("App instalada");
    else
      toast.info("Instálala desde el menú del navegador", {
        description:
          "En Chrome: menú ⋮ → Añadir a pantalla de inicio. En iPhone: Compartir → Añadir a inicio.",
      });
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 safe-top">
      <header className="animate-rise py-5">
        <h1 className="font-display text-2xl font-bold">Perfil</h1>
        <p className="text-sm text-muted-foreground">
          Nivel {level.level} · {level.name}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <StatTile
          label="XP"
          value={data?.xp ?? 0}
          tone="primary"
          hint={level.nextName ? `${level.toNext} para ${level.nextName}` : "Máximo"}
        />
        <StatTile label="Racha" value={data?.streak_days ?? 0} unit="días" tone="accent" />
      </div>

      <section className="mt-6 space-y-3">
        <SectionTitle>Datos</SectionTitle>
        <GlassCard className="space-y-3 p-4">
          <Input
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            placeholder="Nombre"
            className="h-11 rounded-2xl"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              value={form.weight_kg}
              onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
              placeholder="Peso (kg)"
              inputMode="decimal"
              className="h-11 rounded-2xl"
            />
            <Input
              value={form.height_cm}
              onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
              placeholder="Altura (cm)"
              inputMode="numeric"
              className="h-11 rounded-2xl"
            />
          </div>
        </GlassCard>
      </section>

      <section className="mt-6">
        <SectionTitle>Objetivo</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <Chip key={g} active={form.goal === g} onClick={() => setForm({ ...form, goal: g })}>
              {g}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Experiencia</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {EXPERIENCE.map((x) => (
            <Chip
              key={x}
              active={form.experience === x}
              onClick={() => setForm({ ...form, experience: x })}
            >
              {x}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Material</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT.map((eq) => (
            <Chip
              key={eq}
              active={form.equipment.includes(eq)}
              onClick={() =>
                setForm({
                  ...form,
                  equipment: form.equipment.includes(eq)
                    ? form.equipment.filter((x) => x !== eq)
                    : [...form.equipment, eq],
                })
              }
            >
              {eq}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>App</SectionTitle>
        <GlassCard className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold">Instalar GYM BATTLE</p>
            <p className="text-xs text-muted-foreground">
              Acceso directo en tu móvil y funciona sin conexión.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={install}>
            <Download className="size-4" />
            Instalar
          </Button>
        </GlassCard>
      </section>

      <Button className="mt-6 h-13 w-full rounded-3xl py-4 text-base font-bold" onClick={save}>
        Guardar cambios
      </Button>

      <Button
        variant="ghost"
        className="mt-3 h-12 w-full rounded-2xl text-muted-foreground"
        onClick={signOut}
      >
        <LogOut className="size-4" />
        Cerrar sesión
      </Button>
    </main>
  );
}
