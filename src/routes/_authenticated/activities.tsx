import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, Trophy, Calendar, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { activities, users, currentUser } from "@/lib/nexus-data";

export const Route = createFileRoute("/_authenticated/activities")({
  head: () => ({ meta: [{ title: "Activities — Nexus" }] }),
  component: ActivitiesPage,
});

function ActivitiesPage() {
  const qotd = activities.find((a) => a.kind === "qotd")!;
  const events = activities.filter((a) => a.kind === "event");
  const [answer, setAnswer] = useState("");
  const [responses, setResponses] = useState(qotd.responses ?? []);

  function submit() {
    const v = answer.trim();
    if (!v) return;
    // Mock AI ranking
    const rank = Math.min(100, 40 + v.length / 2 + (v.includes(".") ? 10 : 0));
    setResponses((r) => [{ userId: currentUser.id, body: v, aiRank: Math.round(rank) }, ...r]);
    setAnswer("");
    toast.success(`AI ranked your answer: ${Math.round(rank)}`, {
      description: rank > 80 ? "Top tier! +50 NP" : rank > 50 ? "Solid take. +20 NP" : "+10 NP for participating",
    });
  }

  const sortedResponses = [...responses].sort((a, b) => b.aiRank - a.aiRank);

  return (
    <AppShell>
      <PageHeader
        title="Activities"
        subtitle="Question of the Day · Events · AI-ranked answers"
        icon={<Sparkles className="size-5" />}
      />

      <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* QOTD column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="relative rounded-3xl p-8 overflow-hidden border border-primary/20" style={{ background: "var(--gradient-glass)" }}>
            <div className="absolute -top-20 -left-10 size-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Question of the Day</span>
                <span className="size-1 rounded-full bg-muted-foreground/40" />
                <span className="text-[10px] font-mono text-muted-foreground">AI ranked · resets midnight</span>
              </div>
              <h2 className="font-display text-2xl font-bold leading-tight text-pretty max-w-2xl">{qotd.description}</h2>

              <div className="mt-6 flex items-start gap-3">
                <NexusAvatar user={currentUser} size="md" showStatus={false} />
                <div className="flex-1 rounded-2xl bg-background/40 border border-border focus-within:border-primary/40 transition-colors p-3">
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    rows={2}
                    placeholder="Compose your answer — quality earns more NP"
                    className="w-full bg-transparent resize-none outline-none text-sm placeholder:text-muted-foreground/60"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Top tier: +50 NP</div>
                    <button
                      onClick={submit}
                      disabled={!answer.trim()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-40 hover:bg-primary/90"
                    >
                      <Send className="size-3.5" /> Submit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg">Leaderboard</h3>
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{sortedResponses.length} responses</span>
            </div>
            <div className="space-y-2">
              {sortedResponses.map((r, i) => {
                const u = users[r.userId];
                return (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-surface border border-border hover:border-primary/30 transition-colors animate-float-up">
                    <div className="flex flex-col items-center gap-1 w-12">
                      <div className="text-2xl font-display font-extrabold text-shimmer">{i + 1}</div>
                      <div className="text-[9px] font-mono uppercase text-muted-foreground">rank</div>
                    </div>
                    <NexusAvatar user={u} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-semibold text-sm">{u.displayName}</span>
                        <span className="text-[10px] font-mono text-muted-foreground">@{u.username}</span>
                      </div>
                      <p className="text-sm text-foreground/85 leading-relaxed">{r.body}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="text-xs font-mono font-bold text-primary">{r.aiRank}</div>
                      <Trophy className="size-3 text-amber-400" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Events column */}
        <aside className="space-y-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-display font-bold text-lg">Upcoming Events</h3>
            <button className="text-xs text-primary font-semibold hover:underline">+ New</button>
          </div>
          {events.map((e) => (
            <div key={e.id} className="rounded-2xl border border-border p-4 bg-surface hover:border-primary/30 transition-colors group">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="size-3.5 text-primary" />
                <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{e.at}</span>
              </div>
              <div className="font-semibold mb-1">{e.title}</div>
              <p className="text-xs text-muted-foreground leading-relaxed">{e.description}</p>
              <button
                onClick={() => toast.success(`RSVP'd to ${e.title}`)}
                className="mt-3 w-full py-2 rounded-lg bg-white/5 hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-colors"
              >
                RSVP
              </button>
            </div>
          ))}
        </aside>
      </div>
    </AppShell>
  );
}
