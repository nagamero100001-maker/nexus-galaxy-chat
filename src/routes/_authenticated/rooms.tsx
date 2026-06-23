import { createFileRoute } from "@tanstack/react-router";
import { Radio, Plus, Users, Mic, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { rooms as seedRooms, users, currentUser, type Room } from "@/lib/nexus-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/rooms")({
  head: () => ({ meta: [{ title: "Rooms — Nexus" }] }),
  component: RoomsPage,
});

function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>(seedRooms);
  const [createdToday] = useState(false); // would come from backend; 1 room/day limit

  function createRoom() {
    if (createdToday) {
      toast.error("Daily limit reached", { description: "You can host 1 room per day. Try again tomorrow." });
      return;
    }
    const name = prompt("Room name?")?.trim();
    if (!name) return;
    setRooms((r) => [
      { id: `r_${Date.now()}`, name, topic: "new", hostId: currentUser.id, participants: [currentUser.id], capacity: 12, isLive: true },
      ...r,
    ]);
    toast.success("Room created", { description: `${name} is live.` });
  }

  return (
    <AppShell>
      <PageHeader
        title="Rooms"
        subtitle="Live voice spaces · 1 room per day per host"
        icon={<Radio className="size-5" />}
        actions={
          <button
            onClick={createRoom}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all hover:-translate-y-0.5 shadow-[var(--shadow-glow-sm)]"
          >
            <Plus className="size-4" /> Host Room
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto p-8">
        <div className="mb-8">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">Live now</div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {rooms.filter((r) => r.isLive).map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">Scheduled</div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {rooms.filter((r) => !r.isLive).map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function RoomCard({ room }: { room: Room }) {
  const host = users[room.hostId];
  const speakers = room.participants.map((id) => users[id]).filter(Boolean);
  return (
    <div className={cn(
      "relative rounded-3xl p-5 border border-border bg-surface overflow-hidden group transition-all hover:-translate-y-1 hover:border-primary/40",
      room.isLive && "hover:shadow-[var(--shadow-glow-sm)]",
    )}>
      <div className="absolute -top-16 -right-16 size-40 rounded-full bg-primary/10 blur-3xl group-hover:bg-primary/20 transition-colors" />
      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="font-display font-bold text-lg leading-tight">{room.name}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{room.topic}</div>
          </div>
          {room.isLive ? (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse-glow" /> Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              <Lock className="size-3" /> Soon
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 mb-4">
          <NexusAvatar user={host} size="sm" showStatus={false} />
          <span className="text-xs text-muted-foreground">hosted by <span className="text-foreground font-medium">@{host.username}</span></span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex -space-x-2">
            {speakers.slice(0, 4).map((u) => (
              <div key={u.id} className="ring-2 ring-surface rounded-full"><NexusAvatar user={u} size="sm" showStatus={false} /></div>
            ))}
            {speakers.length > 4 && (
              <div className="size-7 rounded-full bg-muted text-[10px] font-bold grid place-items-center ring-2 ring-surface">+{speakers.length - 4}</div>
            )}
          </div>
          <button
            onClick={() => toast.success(`Joined ${room.name}`)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-colors"
          >
            <Mic className="size-3.5" /> Join
          </button>
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          <Users className="size-3" /> {speakers.length} / {room.capacity}
        </div>
      </div>
    </div>
  );
}
