import { Phone, PhoneOff, Mic, MicOff, PhoneIncoming } from "lucide-react";
import { useEffect, useState } from "react";
import { useVoiceCall } from "@/lib/voice-call";
import { NexusAvatar } from "./Avatar";

export function CallOverlay() {
  const { state, muted, accept, decline, hangup, toggleMute } = useVoiceCall();
  const [elapsed, setElapsed] = useState("00:00");

  useEffect(() => {
    if (state.phase !== "in-call") return;
    const tick = () => {
      const s = Math.floor((Date.now() - state.startedAt) / 1000);
      setElapsed(`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [state]);

  if (state.phase === "idle") return null;

  if (state.phase === "ringing-in") {
    return (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 backdrop-blur-md p-4">
        <div className="w-full max-w-sm rounded-3xl glass-strong border border-border p-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] font-bold uppercase tracking-widest mb-4">
            <PhoneIncoming className="size-3 animate-pulse" /> Incoming call
          </div>
          <div className="mx-auto mb-3 animate-pulse-glow inline-block rounded-full"><NexusAvatar user={state.peer} size="lg" /></div>
          <div className="font-display font-bold text-xl">{state.peer.display_name}</div>
          <div className="text-xs text-muted-foreground font-mono">@{state.peer.username}</div>
          <div className="flex items-center justify-center gap-4 mt-7">
            <button onClick={decline} className="size-14 rounded-full bg-red-500 hover:bg-red-600 grid place-items-center text-white shadow-lg transition-all hover:-translate-y-0.5">
              <PhoneOff className="size-5" />
            </button>
            <button onClick={accept} className="size-14 rounded-full bg-emerald-500 hover:bg-emerald-600 grid place-items-center text-white shadow-lg transition-all hover:-translate-y-0.5">
              <Phone className="size-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const label =
    state.phase === "ringing-out" ? "Ringing…" :
    state.phase === "connecting" ? "Connecting…" :
    elapsed;

  return (
    <div className="fixed bottom-6 right-6 z-[90] w-80 rounded-2xl glass-strong border border-primary/30 p-4 shadow-[var(--shadow-glow-sm)]">
      <div className="flex items-center gap-3">
        <NexusAvatar user={state.peer} size="md" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{state.peer.display_name}</div>
          <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{label}</div>
        </div>
        <button
          onClick={toggleMute}
          disabled={state.phase !== "in-call"}
          className="size-10 rounded-full bg-white/5 hover:bg-white/10 grid place-items-center disabled:opacity-40"
          title={muted ? "Unmute" : "Mute"}
        >
          {muted ? <MicOff className="size-4 text-red-400" /> : <Mic className="size-4" />}
        </button>
        <button
          onClick={hangup}
          className="size-10 rounded-full bg-red-500 hover:bg-red-600 grid place-items-center text-white"
          title="Hang up"
        >
          <PhoneOff className="size-4" />
        </button>
      </div>
    </div>
  );
}
