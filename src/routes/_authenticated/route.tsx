import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { VoiceCallProvider } from "@/lib/voice-call";
import { CallOverlay } from "@/components/nexus/CallOverlay";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: () => (
    <VoiceCallProvider>
      <Outlet />
      <CallOverlay />
    </VoiceCallProvider>
  ),
});
