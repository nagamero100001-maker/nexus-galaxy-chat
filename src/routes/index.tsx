import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MessageSquare, Radio, Sparkles, Crown } from "lucide-react";
import logo from "@/assets/nexus-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nexus — Premium social, DMs, voice rooms, rewards" },
      { name: "description", content: "Nexus is a premium social app — direct messages, voice rooms, daily activities and rewards. Talk, play, earn NP." },
      { property: "og:image", content: logo.url },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen w-full relative overflow-hidden">
      <div className="absolute -top-40 -left-40 size-[40rem] rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -bottom-40 -right-40 size-[40rem] rounded-full bg-fuchsia-500/15 blur-3xl" />

      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-6">
        <div className="flex items-center gap-3">
          <img src={logo.url} alt="Nexus" width={36} height={36} />
          <span className="font-display font-extrabold text-lg tracking-tight">Nexus</span>
        </div>
        <Link to="/auth" className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold border border-white/10 transition-colors">
          Sign in
        </Link>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-6 sm:px-10 pt-12 sm:pt-20 pb-24">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">
          <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse-glow" /> Now in early access
        </span>
        <h1 className="mt-5 font-display font-extrabold text-5xl sm:text-7xl tracking-tight leading-[1.02] max-w-3xl">
          Where conversations <span className="text-shimmer">earn their place.</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl leading-relaxed">
          Nexus is a premium social space. DM friends, host one daily voice room, answer the AI-ranked Question of the Day, win Nexus Points and unlock Prime perks.
        </p>

        <div className="mt-9 flex flex-wrap gap-3">
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white shadow-[var(--shadow-premium)]"
            style={{ background: "var(--gradient-prime)" }}
          >
            Enter Nexus <ArrowRight className="size-4" />
          </Link>
          <a href="#features" className="inline-flex items-center px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-semibold hover:bg-white/10 transition-colors">
            What's inside
          </a>
        </div>

        <section id="features" className="mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { Icon: MessageSquare, t: "Direct messages", d: "Talk one-on-one. Send images, files and GIFs." },
            { Icon: Radio, t: "Voice rooms", d: "One live room per person per day. Drop in, talk freely." },
            { Icon: Sparkles, t: "Daily activities", d: "Question of the Day, polls, and AI-ranked answers." },
            { Icon: Crown, t: "Nexus Prime", d: "Custom themes, glowing badges, soundboards, 2× points." },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="rounded-2xl border border-border bg-surface p-5">
              <div className="size-10 rounded-xl grid place-items-center bg-primary/10 text-primary mb-3"><Icon className="size-5" /></div>
              <div className="font-display font-bold">{t}</div>
              <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{d}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
