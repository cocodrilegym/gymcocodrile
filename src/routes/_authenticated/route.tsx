import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TabBar } from "@/components/TabBar";
import { startSyncLoop } from "@/lib/offline";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AppShell,
});

function AppShell() {
  useEffect(() => startSyncLoop(), []);

  return (
    <div className="min-h-dvh pb-28">
      <Outlet />
      <TabBar />
    </div>
  );
}
