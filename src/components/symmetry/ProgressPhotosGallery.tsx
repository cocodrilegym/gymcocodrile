"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Image as LucideImage, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getProgressPhotos } from "@/lib/symmetry";
import { GlassCard } from "@/components/glass";

type ProgressPhotosGalleryProps = {
  userId: string;
};

export function ProgressPhotosGallery({ userId }: ProgressPhotosGalleryProps) {
  const { data: photos } = useQuery({
    queryKey: ["progress-photos", userId],
    queryFn: async () => getProgressPhotos(userId),
  });
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [rotated, setRotated] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchUrls = async () => {
      const urls: Record<string, string> = {};
      for (const photo of photos ?? []) {
        const { data } = await supabase.storage
          .from("progress-photos")
          .createSignedUrl(photo.storage_path, 3600);
        if (data?.signedUrl) urls[photo.id] = data.signedUrl;
      }
      setSignedUrls(urls);
    };
    void fetchUrls();
  }, [photos, userId, supabase]);

  if ((photos ?? []).length === 0) {
    return (
      <GlassCard className="p-8 text-center">
        <LucideImage className="mb-2 size-8 text-muted-foreground mx-auto" />
        <p className="text-sm text-muted-foreground">Aún no hay fotos de progreso.</p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-4 space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Galería
        </h3>
        <p className="text-xs text-muted-foreground">{(photos ?? []).length} foto(s)</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(photos ?? []).map((photo) => {
          const url = signedUrls[photo.id];
          const deg = rotated[photo.id] ?? 0;
          return (
            <div
              key={photo.id}
              className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted/40"
            >
              {url ? (
                <img
                  src={url}
                  alt={photo.caption ?? "Foto de progreso"}
                  className={`w-full h-full object-cover transition-transform duration-300 rotate-${deg}`}
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <LucideImage className="size-6 text-muted-foreground" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setRotated({ ...rotated, [photo.id]: (deg + 90) % 360 })}
                className="absolute top-2 right-2 p-1 rounded-full bg-black/30 backdrop-blur text-white hover:bg-black/50"
                aria-label="Rotar"
              >
                <RotateCcw className="size-4" />
              </button>
              {photo.caption && (
                <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent">
                  <p className="text-[0.55rem] text-white truncate">{photo.caption}</p>
                </div>
              )}
              <span className="absolute top-1 left-1 text-[0.5rem] bg-black/50 text-white px-1.5 py-0.5 rounded">
                {new Date(photo.taken_on).toLocaleDateString("es-ES", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
