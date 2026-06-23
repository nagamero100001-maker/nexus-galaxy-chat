import { createFileRoute, Link } from "@tanstack/react-router";
import { Gift, Sparkles, Crown, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { rewards, initialNP, type Reward } from "@/lib/nexus-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/rewards")({
  head: () => ({ meta: [{ title: "Rewards — Nexus" }] }),
  component: RewardsPage,
});

const tierStyles: Record<Reward["tier"], string> = {
  common: "border-border bg-surface",
  rare: "border-cyan-500/30 bg-cyan-500/5",
  prime: "border-primary/40 bg-primary/5",
};

function RewardsPage() {
  const [balance, setBalance] = useState(initialNP);
  const [owned, setOwned] = useState<string[]>([]);

  function redeem(r: Reward) {
    if (owned.includes(r.id)) return;
    if (balance < r.cost) {
      toast.error("Not enough NP", { description: `You need ${r.cost - balance} more.` });
      return;
    }
    setBalance((b) => b - r.cost);
    setOwned((o) => [...o, r.id]);
    toast.success(`Unlocked ${r.title}`, { description: `−${r.cost.toLocaleString()} NP` });
  }

  return (
    <AppShell>
      <PageHeader
        title="Rewards"
        subtitle="Spend Nexus Points · earn by being active, answering, voting"
        icon={<Gift className="size-5" />}
        actions={
          <div className="text-right">
            <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">balance</div>
            <div className="font-display font-extrabold text-xl text-shimmer">{balance.toLocaleString()} NP</div>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        <div className="rounded-3xl p-6 border border-primary/20 relative overflow-hidden" style={{ background: "var(--gradient-glass)" }}>
          <div className="absolute -top-10 -right-10 size-48 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative flex items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Sparkles className="size-3.5 text-primary" /> Earn faster</div>
              <h3 className="font-display font-bold text-xl mt-1">Daily streaks · QOTD answers · room hosting · poll votes</h3>
              <p className="text-sm text-muted-foreground mt-1">All earn NP. Top-ranked QOTD answers earn up to +50 NP.</p>
            </div>
            <Link to="/prime" className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: "var(--gradient-prime)", boxShadow: "var(--shadow-glow-sm)" }}>
              <Crown className="size-4" /> Get Prime · 2×
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rewards.map((r) => {
            const isOwned = owned.includes(r.id);
            const canAfford = balance >= r.cost;
            return (
              <div
                key={r.id}
                className={cn(
                  "rounded-3xl p-6 border transition-all hover:-translate-y-1",
                  tierStyles[r.tier],
                  r.tier === "prime" && "hover:shadow-[var(--shadow-glow-sm)]",
                )}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="text-4xl">{r.icon}</div>
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                    r.tier === "common" && "bg-white/5 text-muted-foreground",
                    r.tier === "rare" && "bg-cyan-500/15 text-cyan-300",
                    r.tier === "prime" && "bg-primary/20 text-primary",
                  )}>
                    {r.tier}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg leading-tight">{r.title}</h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{r.description}</p>

                <button
                  onClick={() => redeem(r)}
                  disabled={isOwned}
                  className={cn(
                    "mt-5 w-full py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center justify-center gap-2",
                    isOwned
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-default"
                      : canAfford
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:-translate-y-0.5"
                      : "bg-muted text-muted-foreground cursor-not-allowed",
                  )}
                >
                  {isOwned ? (<><Check className="size-4" /> Owned</>) : `${r.cost.toLocaleString()} NP`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
