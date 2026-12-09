"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Image, Upload, RefreshCw } from "lucide-react";
import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logProgressPhoto } from "@/lib/symmetry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard, SectionTitle } from "@/components/glass";
import { toast } from "sonner";

type ProgressPhotosUploadProps = {
  userId: string;
  onChange?: () => void;
};

export function ProgressPhotosUpload({ userId, onChange }: ProgressPhotosUploadProps) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Sube solo imágenes");
      return;
    }
    setFile(f);
  }

  async function upload() {
    if (!file) return;
    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}/${today}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("progress-photos")
        .upload(fileName, file, { cacheControl: "3600" });
      if (uploadError) throw uploadError;

      await logProgressPhoto({
        userId,
        storagePath: fileName,
        caption: caption || null,
        takenOn: today,
      });

      setFile(null);
      setCaption("");
      void qc.invalidateQueries({ queryKey: ["progress-photos", userId] });
      void onChange?.();
      toast.success("Foto guardada");
    } catch (e) {
      toast.error("No se pudo subir la foto");
    } finally {
      setUploading(false);
    }
  }

  return (
    <GlassCard className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Fotos de progreso
          </p>
          <p className="text-lg font-bold">Poses guiadas</p>
        </div>
        <Image className="size-5 text-primary" />
      </div>

      <div className="border-2 border-dashed border-border rounded-3xl p-4 text-center">
        <Upload className="mb-2 size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Haz clic para seleccionar una foto</p>
        <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        <Button
          variant="outline"
          size="sm"
          onClick={useCallback(() => {
            const el = document.querySelector('input[type="file"]') as HTMLInputElement | null;
            void el?.click();
          }, [])}
          disabled={uploading}
        >
          Seleccionar imagen
        </Button>
      </div>

      {file && (
        <div className="space-y-2">
          <Input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Descripción (ej. Frente - pecho y abdomen)"
            className="h-10 rounded-xl"
          />
          <Button onClick={upload} disabled={uploading} className="w-full h-10 rounded-xl">
            {uploading ? (
              <>
                <RefreshCw className="size-4 mr-2 animate-spin" />
                Subiendo…
              </>
            ) : (
              "Guardar foto"
            )}
          </Button>
        </div>
      )}
    </GlassCard>
  );
}
