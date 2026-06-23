import { createFileRoute } from "@tanstack/react-router";
import { Gamepad2, Cloud, Play, Users } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { games } from "@/lib/nexus-data";

export const Route = createFileRoute("/_authenticated/games")({
  head: () => ({ meta: [{ title: "Games — Nexus" }] }),
  component: GamesPage,
});

function GamesPage() {
  return (
    <AppShell>
      <PageHeader
        title="Cloud Games"
        subtitle="Stream instantly · no install · earn NP for playing"
        icon={<Gamepad2 className="size-5" />}
        actions={
          <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
            <Cloud className="size-3.5" /> Cloud · 24ms
          </span>
        }
      />

      <div className="flex-1 overflow-y-auto p-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {games.map((g) => (
            <div
              key={g.id}
              className="group relative aspect-[4/5] rounded-3xl overflow-hidden border border-border hover:border-primary/40 transition-all hover:-translate-y-1"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${g.gradient} opacity-80 group-hover:opacity-100 transition-opacity`} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute inset-0 p-5 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-white/80 px-2 py-1 rounded-md bg-black/30 backdrop-blur">{g.tag}</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-white/80">
                    <Users className="size-3" /> {g.players.toLocaleString()}
                  </span>
                </div>
                <div className="mt-auto">
                  <h3 className="font-display font-extrabold text-2xl text-white mb-2 tracking-tight">{g.title}</h3>
                  <button
                    onClick={() => toast.success(`Launching ${g.title}`, { description: "+25 NP for the session" })}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:scale-105 transition-transform"
                  >
                    <Play className="size-3.5 fill-current" /> Play now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
