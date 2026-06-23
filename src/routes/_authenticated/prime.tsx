import { createFileRoute } from "@tanstack/react-router";
import { Crown, Check, Sparkles, Palette, Volume2, Zap, Award } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";

export const Route = createFileRoute("/_authenticated/prime")({
  head: () => ({ meta: [{ title: "Nexus Prime — Nexus" }] }),
  component: PrimePage,
});

const perks = [
  { icon: Palette, title: "Custom profile & themes", desc: "Pick from 6 hand-crafted themes, custom accent colors, animated banner." },
  { icon: Sparkles, title: "Custom message text color", desc: "Make your messages unmistakably you." },
  { icon: Award, title: "Profile badge & glow", desc: "Glowing identifier on your avatar across the app." },
  { icon: Volume2, title: "Chat sound effects", desc: "Trigger sound bites in voice rooms and DMs." },
  { icon: Zap, title: "High-speed file downloads", desc: "Priority CDN routing for shared files." },
  { icon: Crown, title: "2× Nexus Points", desc: "Earn twice the NP on every action, every day." },
];

function PrimePage() {
  return (
    <AppShell>
      <PageHeader title="Nexus Prime" subtitle="Premium membership · cancel anytime" icon={<Crown className="size-5" />} />

      <div className="flex-1 overflow-y-auto p-8">
        <div className="relative rounded-[2rem] overflow-hidden p-10 border border-primary/30 mb-8" style={{ background: "var(--gradient-glass)" }}>
          <div className="absolute -top-32 -right-20 size-96 rounded-full bg-primary/30 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-fuchsia-500/20 blur-3xl" />

          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-mono uppercase tracking-widest mb-5">
              <Crown className="size-3.5 text-primary" /> Founder offer
            </div>
            <h1 className="font-display font-extrabold text-5xl tracking-tight leading-[1.05]">
              Make Nexus <span className="text-shimmer">unmistakably yours.</span>
            </h1>
            <p className="text-lg text-muted-foreground mt-4 leading-relaxed">
              Custom themes, glowing badges, soundboards, and double the points. Everything you need to stand out — minus the noise.
            </p>

            <div className="flex items-baseline gap-3 mt-6">
              <span className="font-display font-extrabold text-5xl">$9.99</span>
              <span className="text-muted-foreground">/ month</span>
              <span className="ml-3 text-xs font-mono uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">Or 12,000 NP/mo</span>
            </div>

            <div className="flex gap-3 mt-7">
              <button
                onClick={() => toast.success("Welcome to Nexus Prime", { description: "Premium perks unlocked." })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white shadow-[var(--shadow-premium)] hover:-translate-y-0.5 transition-all"
                style={{ background: "var(--gradient-prime)" }}
              >
                <Crown className="size-4" /> Subscribe
              </button>
              <button className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold border border-white/10">
                Gift Prime
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {perks.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="rounded-2xl p-6 bg-surface border border-border hover:border-primary/30 transition-colors group">
                <div className="size-11 rounded-xl grid place-items-center bg-primary/10 text-primary mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Icon className="size-5" />
                </div>
                <div className="font-display font-bold">{p.title}</div>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
          Renews monthly · cancel anytime · prices in USD
        </div>
      </div>
    </AppShell>
  );
}
