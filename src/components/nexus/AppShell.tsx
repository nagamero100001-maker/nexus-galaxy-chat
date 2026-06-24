import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  MessageSquare,
  Radio,
  Sparkles,
  ListChecks,
  Gift,
  Crown,
  Shield,
  Settings,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useProfile, useIsAdmin } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import logo from "@/assets/nexus-logo.png.asset.json";
import { NexusAvatar } from "./Avatar";

type NavItem = { to: string; label: string; icon: LucideIcon };

const primary: NavItem[] = [
  { to: "/dms", label: "Messages", icon: MessageSquare },
  { to: "/rooms", label: "Rooms", icon: Radio },
  { to: "/activities", label: "Activities", icon: Sparkles },
];
const secondary: NavItem[] = [
  { to: "/polls", label: "Daily Polls", icon: ListChecks },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/prime", label: "Nexus Prime", icon: Crown },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: profile } = useProfile();
  const { data: isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex h-screen w-full overflow-hidden text-foreground">
      <aside className="w-72 shrink-0 flex flex-col glass-strong border-r border-border">
        <div className="px-6 pt-6 pb-4 flex items-center gap-3">
          <img src={logo.url} alt="" width={40} height={40} className="rounded-2xl" />
          <div>
            <div className="font-display font-bold text-lg tracking-tight">Nexus</div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">premium social</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-6 pt-2">
          <NavSection label="Social" items={primary} isActive={isActive} />
          <NavSection label="Discover" items={secondary} isActive={isActive} />
          {isAdmin && (
            <NavSection
              label="Admin"
              items={[{ to: "/admin", label: "Admin Panel", icon: Shield }]}
              isActive={isActive}
            />
          )}

          <div className="px-3">
            <div className="relative rounded-2xl p-5 overflow-hidden" style={{ background: "var(--gradient-glass)", border: "1px solid oklch(0.62 0.24 300 / 0.25)" }}>
              <div className="absolute -top-12 -right-10 size-32 rounded-full" style={{ background: "var(--glow)", filter: "blur(40px)", opacity: 0.25 }} />
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">Balance</span>
                  <span className="text-[10px] font-mono text-primary">NP</span>
                </div>
                <div className="font-display text-3xl font-extrabold text-shimmer">
                  {(profile?.np_balance ?? 0).toLocaleString()}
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

        <div className="p-4 border-t border-border flex items-center gap-3">
          <NexusAvatar user={profile ?? undefined} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate flex items-center gap-1.5">
              {profile?.display_name || "…"}
              {profile?.is_prime && <Crown className="size-3 text-primary" />}
            </div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest truncate">
              @{profile?.username || "loading"}
            </div>
          </div>
          <button
            onClick={signOut}
            title="Sign out"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <LogOut className="size-4" />
          </button>
          <Settings className="hidden size-4" />
        </div>
      </aside>

      <main className="flex-1 min-w-0 relative overflow-hidden flex flex-col">{children}</main>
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
            </Link>
          );
        })}
      </div>
    </section>
  );
}
