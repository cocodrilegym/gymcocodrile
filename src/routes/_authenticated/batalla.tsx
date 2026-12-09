import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Swords, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState, GlassCard, SectionTitle } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { battleScore, buildBattle, type PrRow } from "@/lib/battle";
import { getGymBro, getRecords, getWorkouts } from "@/lib/data";
import { fmtVolume, startOfWeek } from "@/lib/gym";

export const Route = createFileRoute("/_authenticated/batalla")({
  head: () => ({
    meta: [
      { title: "Batalla — GYM BATTLE" },
      {
        name: "description",
        content: "Compite 1v1 con tu gym bro: PRs, volumen y retos semanales.",
      },
      { property: "og:title", content: "Batalla — GYM BATTLE" },
      { property: "og:description", content: "Marcador 1v1 en tiempo real con tu gym bro." },
    ],
  }),
  component: BattlePage,
});

function BattlePage() {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  const { data } = useQuery({
    queryKey: ["battle"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user!.id;
      const weekStart = startOfWeek().toISOString();
      const [mine, bro, myWeek] = await Promise.all([
        getRecords(userId),
        getGymBro(userId),
        getWorkouts(userId, weekStart),
      ]);
      const broRecords = bro ? await getRecords(bro.id) : [];
      const broWeek = bro ? await getWorkouts(bro.id, weekStart) : [];
      const pending = await supabase
        .from("friendships")
        .select("*")
        .eq("addressee_id", userId)
        .eq("status", "pending");
      return { mine, bro, broRecords, myWeek, broWeek, pending: pending.data ?? [], userId };
    },
  });

  const lines = buildBattle((data?.mine ?? []) as PrRow[], (data?.broRecords ?? []) as PrRow[]);
  const score = battleScore(lines);
  const myVolume = (data?.myWeek ?? []).reduce((t, w) => t + Number(w.total_volume ?? 0), 0);
  const broVolume = (data?.broWeek ?? []).reduce((t, w) => t + Number(w.total_volume ?? 0), 0);

  async function invite() {
    if (!email.trim()) return;
    setInviting(true);
    try {
      const { data: found, error } = await supabase.rpc("invite_by_email", {
        p_email: email.trim(),
      });
      if (error) throw error;
      const invited = (found ?? [])[0] as { friend_id: string; friend_name: string } | undefined;
      if (!invited) {
        toast.error("No encontramos a nadie con ese email", {
          description: "Tu gym bro debe crear su cuenta primero.",
        });
        return;
      }
      toast.success(`Invitación enviada a ${invited.friend_name}`);
      setEmail("");
      void qc.invalidateQueries({ queryKey: ["battle"] });
    } catch (e) {
      toast.error("No se pudo invitar", { description: (e as Error).message });
    } finally {
      setInviting(false);
    }
  }

  async function accept(id: string) {
    await supabase.from("friendships").update({ status: "accepted" }).eq("id", id);
    void qc.invalidateQueries();
    toast.success("¡Batalla activada!");
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 safe-top">
      <header className="animate-rise py-5">
        <h1 className="font-display text-2xl font-bold">Batalla</h1>
        <p className="text-sm text-muted-foreground">1 contra 1, sin excusas.</p>
      </header>

      {(data?.pending ?? []).map((p) => (
        <GlassCard key={p.id} glow="rival" className="mb-3 flex items-center justify-between p-4">
          <p className="text-sm font-semibold">Tienes una invitación pendiente</p>
          <Button size="sm" onClick={() => accept(p.id)}>
            Aceptar
          </Button>
        </GlassCard>
      ))}

      {data?.bro ? (
        <>
          <GlassCard strong glow={score.you >= score.bro ? "primary" : "rival"} className="p-5">
            <div className="flex items-center justify-between">
              <div className="text-center">
                <p className="text-[0.6rem] font-bold uppercase tracking-widest text-primary">Tú</p>
                <p className="numeric mt-1 text-6xl font-extrabold text-primary">{score.you}</p>
              </div>
              <Swords className="size-7 text-muted-foreground" />
              <div className="text-center">
                <p className="text-[0.6rem] font-bold uppercase tracking-widest text-rival">
                  {data.bro.display_name}
                </p>
                <p className="numeric mt-1 text-6xl font-extrabold text-rival">{score.bro}</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-center text-xs">
              <div>
                <p className="text-muted-foreground">Volumen semanal</p>
                <p className="numeric mt-1 text-lg font-bold text-primary">{fmtVolume(myVolume)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Volumen semanal</p>
                <p className="numeric mt-1 text-lg font-bold text-rival">{fmtVolume(broVolume)}</p>
              </div>
            </div>
          </GlassCard>

          <section className="mt-6">
            <SectionTitle>Cara a cara por ejercicio</SectionTitle>
            <div className="space-y-2">
              {lines.map((line) => (
                <GlassCard key={line.exercise} className="p-3.5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {line.exercise}
                  </p>
                  <div className="flex items-center justify-between text-sm">
                    <span
                      className={`numeric font-bold ${
                        line.winner === "you" ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {line.you ? `${line.you.weight} kg × ${line.you.reps}` : "—"}
                    </span>
                    <span className="text-[0.6rem] uppercase tracking-widest text-muted-foreground">
                      vs
                    </span>
                    <span
                      className={`numeric font-bold ${
                        line.winner === "bro" ? "text-rival" : "text-muted-foreground"
                      }`}
                    >
                      {line.bro ? `${line.bro.weight} kg × ${line.bro.reps}` : "—"}
                    </span>
                  </div>
                </GlassCard>
              ))}
              {lines.length === 0 ? (
                <GlassCard className="p-4 text-sm text-muted-foreground">
                  Todavía no hay récords que comparar.
                </GlassCard>
              ) : null}
            </div>
          </section>
        </>
      ) : (
        <EmptyState
          icon={<UserPlus className="size-7" />}
          title="Invita a tu gym bro"
          description="Cuando acepte, veréis vuestros PRs y volumen enfrentados en tiempo real."
          action={
            <div className="flex w-full flex-col gap-2">
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@de-tu-gymbro.com"
                className="h-11 rounded-2xl"
                inputMode="email"
              />
              <Button onClick={invite} disabled={inviting}>
                {inviting ? "Enviando…" : "Enviar invitación"}
              </Button>
            </div>
          }
        />
      )}
    </main>
  );
}
