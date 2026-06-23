import { Mic, MicOff, Phone, Headphones } from "lucide-react";
import { useState } from "react";
import { users, rooms } from "@/lib/nexus-data";
import { NexusAvatar } from "./Avatar";

export function ActiveCallBar({ onLeave }: { onLeave: () => void }) {
  const [muted, setMuted] = useState(false);
  const room = rooms[0];
  const participants = room.participants.map((id) => users[id]).filter(Boolean);

  return (
    <div className="absolute bottom-4 right-4 w-80 glass-strong rounded-2xl p-4 border border-primary/30 shadow-[var(--shadow-premium)] animate-float-up z-30">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-400 animate-pulse-glow" />
          <div>
            <div className="text-xs font-semibold">{room.name}</div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">live · {participants.length} in</div>
          </div>
        </div>
        <div className="flex items-end gap-0.5 h-4">
          {[0, 0.1, 0.2, 0.3].map((d, i) => (
            <span
              key={i}
              className="w-0.5 bg-primary rounded-full animate-voice-wave"
              style={{ animationDelay: `${d}s`, height: "100%" }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <div className="flex -space-x-2 flex-1">
          {participants.slice(0, 4).map((u) => (
            <div key={u.id} className="ring-2 ring-background rounded-full">
              <NexusAvatar user={u} size="sm" showStatus={false} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setMuted((m) => !m)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium transition-colors"
        >
          {muted ? <MicOff className="size-3.5 text-rose-400" /> : <Mic className="size-3.5" />}
          {muted ? "Muted" : "Mic"}
        </button>
        <button className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium transition-colors">
          <Headphones className="size-3.5" /> Deafen
        </button>
        <button
          onClick={onLeave}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-400 hover:text-white text-xs font-bold transition-colors"
        >
          <Phone className="size-3.5 rotate-[135deg]" /> Leave
        </button>
      </div>
    </div>
  );
}
