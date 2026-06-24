import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Radio, Plus, Users, Mic } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-current-user";

export const Route = createFileRoute("/_authenticated/rooms")({
  head: () => ({ meta: [{ title: "Rooms — Nexus" }] }),
  component: RoomsPage,
});

function RoomsPage() {
  const { user } = useAuthUser();
  const qc = useQueryClient();

  const { data: rooms } = useQuery({
    queryKey: ["rooms"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rooms")
        .select("*, host:profiles!rooms_host_id_fkey(id,username,display_name,avatar_url,is_prime,custom_color)")
        .order("started_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return data ?? [];
    },
  });

  const createRoom = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const title = window.prompt("Room title?")?.trim();
      if (!title) return;
      const topic = window.prompt("Topic (optional)?")?.trim() || null;
      const { error } = await supabase.from("rooms").insert({ host_id: user.id, title, topic });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rooms"] });
      toast.success("Room is live");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't create room"),
  });

  return (
    <AppShell>
      <PageHeader
        title="Rooms"
        subtitle="Live voice spaces · 1 room per day per host"
        icon={<Radio className="size-5" />}
        actions={
          <button
            onClick={() => createRoom.mutate()}
            disabled={createRoom.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all hover:-translate-y-0.5 shadow-[var(--shadow-glow-sm)] disabled:opacity-50"
          >
            <Plus className="size-4" /> Host Room
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto p-8">
        {!rooms?.length && (
          <div className="text-center py-20 text-muted-foreground text-sm">No live rooms yet. Be the first to host.</div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {rooms?.map((room) => <RoomCard key={room.id} room={room} />)}
        </div>
      </div>
    </AppShell>
  );
}

function RoomCard({ room }: { room: any }) {
  const { user } = useAuthUser();
  const [joined, setJoined] = useState(false);
  const { data: participants } = useQuery({
    queryKey: ["room_participants", room.id],
    queryFn: async () => {
      const { data: rows } = await supabase
        .from("room_participants")
        .select("user_id")
        .eq("room_id", room.id)
        .is("left_at", null);
      const ids = (rows ?? []).map((r) => r.user_id);
      if (!ids.length) return [] as Array<{ user_id: string; profile: any }>;
      const { data: ps } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url,is_prime,custom_color")
        .in("id", ids);
      const map = new Map((ps ?? []).map((p) => [p.id, p]));
      return (rows ?? []).map((r) => ({ user_id: r.user_id, profile: map.get(r.user_id) }));
    },
    refetchInterval: 10000,
  });

  async function join() {
    if (!user) return;
    const { error } = await supabase.from("room_participants").upsert({ room_id: room.id, user_id: user.id, left_at: null });
    if (error) return toast.error(error.message);
    setJoined(true);
    toast.success(`Joined ${room.title}`);
  }

  const count = participants?.length ?? 0;
  return (
    <div className="relative rounded-3xl p-5 border border-border bg-surface overflow-hidden group transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-[var(--shadow-glow-sm)]">
      <div className="absolute -top-16 -right-16 size-40 rounded-full bg-primary/10 blur-3xl group-hover:bg-primary/20 transition-colors" />
      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="font-display font-bold text-lg leading-tight">{room.title}</div>
            {room.topic && <div className="text-xs text-muted-foreground mt-0.5">{room.topic}</div>}
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse-glow" /> Live
          </span>
        </div>
        <div className="flex items-center gap-2 mb-4">
          <NexusAvatar user={room.host} size="sm" />
          <span className="text-xs text-muted-foreground">hosted by <span className="text-foreground font-medium">@{room.host?.username}</span></span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex -space-x-2">
            {participants?.slice(0, 4).map((p) => (
              <div key={p.user_id} className="ring-2 ring-surface rounded-full"><NexusAvatar user={p.profile} size="sm" /></div>
            ))}
            {count > 4 && (
              <div className="size-7 rounded-full bg-muted text-[10px] font-bold grid place-items-center ring-2 ring-surface">+{count - 4}</div>
            )}
          </div>
          <button
            onClick={join}
            disabled={joined}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Mic className="size-3.5" /> {joined ? "In room" : "Join"}
          </button>
        </div>
        <div className="mt-4 flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          <Users className="size-3" /> {count} present
        </div>
      </div>
    </div>
  );
}
