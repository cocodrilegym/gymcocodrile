import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Scale, Image, Ruler } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getProfile } from "@/lib/data";
import { BodyWeightForm } from "@/components/symmetry/BodyWeightForm";
import { BodyWeightChart } from "@/components/symmetry/BodyWeightChart";
import { BodyMeasurementsForm } from "@/components/symmetry/BodyMeasurementsForm";
import { SymmetryAnalysis } from "@/components/symmetry/SymmetryAnalysis";
import { ProgressPhotosUpload } from "@/components/symmetry/ProgressPhotosUpload";
import { ProgressPhotosGallery } from "@/components/symmetry/ProgressPhotosGallery";
import { GlassCard, SectionTitle } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/fisico")({
  head: () => ({
    meta: [
      { title: "Físico — GYM BATTLE" },
      {
        name: "description",
        content: "Fotos de progreso, medidas corporales, peso y análisis de simetría.",
      },
    ],
  }),
  component: FisicoPage,
});

function FisicoPage() {
  const { data: auth } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  const userId = auth?.id;

  const { data: profile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      if (!userId) return null;
      return getProfile(userId);
    },
    enabled: !!userId,
  });

  const heightCm = profile?.height_cm ?? null;

  if (!userId) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-muted-foreground">Cargando sesión…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-8 safe-top">
      <header className="animate-rise py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Físico</h1>
            <p className="text-sm text-muted-foreground">Fotos, medidas, peso y simetría</p>
          </div>
          <Button asChild size="sm" className="text-xs">
            <Link to="/">Volver al inicio</Link>
          </Button>
        </div>
      </header>

      <section className="mt-4">
        <SectionTitle>Peso corporal</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <BodyWeightForm userId={userId} />
          <BodyWeightChart userId={userId} />
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Medidas corporales</SectionTitle>
        <div className="grid grid-cols-1 gap-3">
          <BodyMeasurementsForm userId={userId} />
          <SymmetryAnalysis userId={userId} heightCm={heightCm} />
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Fotos de progreso</SectionTitle>
        <div className="grid grid-cols-1 gap-3">
          <ProgressPhotosUpload userId={userId} />
          <ProgressPhotosGallery userId={userId} />
        </div>
      </section>
    </main>
  );
}
