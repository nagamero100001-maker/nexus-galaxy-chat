import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  MessageSquare,
  Radio,
  Sparkles,
  ListChecks,
  Gamepad2,
  Gift,
  Crown,
  LogOut,
  Search,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { cn } from "@/lib/utils";
import { initialNP } from "@/lib/nexus-data";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { ActiveCallBar } from "./ActiveCallBar";

type NavItem = { to: string; label: string; icon: LucideIcon; badge?: string };

const primary: NavItem[] = [
  { to: "/dms", label: "Messages", icon: MessageSquare, badge: "3" },
  { to: "/rooms", label: "Rooms", icon: Radio },
  { to: "/activities", label: "Activities", icon: Sparkles },
];
const secondary: NavItem[] = [
  { to: "/polls", label: "Daily Polls", icon: ListChecks },
  { to: "/games", label: "Games", icon: Gamepad2 },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/prime", label: "Nexus Prime", icon: Crown },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [callOpen, setCallOpen] = useState(true);
  const profile = useProfile();
  const navigate = useNavigate();

  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex h-screen w-full overflow-hidden text-foreground">
      {/* Sidebar */}
      <aside className="w-72 shrink-0 flex flex-col glass-strong border-r border-border">
        {/* Brand */}
        <div className="px-6 pt-6 pb-4 flex items-center gap-3">
          <div className="size-10 rounded-2xl grid place-items-center" style={{ background: "var(--gradient-prime)", boxShadow: "var(--shadow-glow-sm)" }}>
            <span className="font-display font-extrabold text-lg text-white">N</span>
          </div>
          <div>
            <div className="font-display font-bold text-lg tracking-tight">Nexus</div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">v0.9 midnight</div>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              placeholder="Search"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-muted/50 border border-border focus:outline-none focus:border-primary/40 placeholder:text-muted-foreground/70"
            />
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-6 animate-float-up">
          <NavSection label="Social" items={primary} isActive={isActive} />
          <NavSection label="Discover" items={secondary} isActive={isActive} />

          <div className="px-3">
            <div className="relative rounded-2xl p-5 overflow-hidden" style={{ background: "var(--gradient-glass)", border: "1px solid oklch(0.62 0.24 300 / 0.25)" }}>
              <div className="absolute -top-12 -right-10 size-32 rounded-full" style={{ background: "var(--glow)", filter: "blur(40px)", opacity: 0.25 }} />
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">Balance</span>
                  <span className="text-[10px] font-mono text-primary">NP</span>
                </div>
                <div className="font-display text-3xl font-extrabold text-shimmer">
                  {(profile?.np_balance ?? initialNP).toLocaleString()}
                </div>
                <Link
                  to="/rewards"
                  className="mt-3 block text-center w-full py-2 rounded-xl bg-white/5 border border-white/10 text-[11px] font-semibold uppercase tracking-wider hover:bg-white/10 transition-colors"
                >
                  Shop Rewards
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* User */}
        <div className="p-4 border-t border-border flex items-center gap-3">
          <div
            className="size-10 rounded-full grid place-items-center font-display font-bold text-sm shrink-0"
            style={{ background: "var(--gradient-prime)", color: "white" }}
          >
            {(profile?.display_name ?? profile?.username ?? "?").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate flex items-center gap-1.5">
              {profile?.display_name ?? "Loading…"}
              {profile?.is_prime && <Crown className="size-3 text-primary" />}
            </div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest truncate">
              @{profile?.username ?? "…"}
            </div>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 relative overflow-hidden">
        {children}
        {callOpen && <ActiveCallBar onLeave={() => setCallOpen(false)} />}
      </main>
    </div>
  );
}

function NavSection({ label, items, isActive }: { label: string; items: NavItem[]; isActive: (to: string) => boolean }) {
  return (
    <section>
      <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all relative group",
                active
                  ? "bg-primary/10 text-foreground border border-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent",
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-r-full bg-primary shadow-[0_0_8px_oklch(0.62_0.24_300)]" />
              )}
              <Icon className={cn("size-4 transition-colors", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
              <span className="font-medium flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">{item.badge}</span>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
