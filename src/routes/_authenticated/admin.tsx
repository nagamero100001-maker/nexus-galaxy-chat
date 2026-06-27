import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Shield, Plus, Trash2, Star, Crown, Coins } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: r } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", u.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!r) throw redirect({ to: "/dms" });
  },
  head: () => ({ meta: [{ title: "Admin — Nexus" }] }),
  component: AdminPage,
});

function AdminPage() {
  const [tab, setTab] = useState<"polls" | "qotd" | "users">("polls");
  return (
    <AppShell>
      <PageHeader title="Admin Panel" subtitle="Manage polls, QOTD, and members" icon={<Shield className="size-5" />} />
      <div className="px-8 pt-4 border-b border-border flex gap-1">
        {(["polls", "qotd", "users"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-t-xl text-sm font-semibold capitalize ${tab === t ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-8">
        {tab === "polls" && <PollsAdmin />}
        {tab === "qotd" && <QotdAdmin />}
        {tab === "users" && <UsersAdmin />}
      </div>
    </AppShell>
  );
}

function PollsAdmin() {
  const qc = useQueryClient();
  const { data: polls } = useQuery({
    queryKey: ["admin_polls"],
    queryFn: async () => (await supabase.from("polls").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const create = useMutation({
    mutationFn: async () => {
      const q = window.prompt("Poll question?")?.trim();
      if (!q) return;
      const rawOpts = window.prompt("Options (comma-separated)?")?.trim();
      if (!rawOpts) return;
      const options = rawOpts.split(",").map((o) => o.trim()).filter(Boolean);
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("polls").insert({ question: q, options, created_by: u.user!.id, is_active: true });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin_polls"] }); toast.success("Poll created"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const toggle = useMutation({
    mutationFn: async (p: any) => {
      const { error } = await supabase.from("polls").update({ is_active: !p.is_active }).eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin_polls"] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("polls").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin_polls"] }),
  });
  return (
    <div>
      <button onClick={() => create.mutate()} className="mb-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"><Plus className="size-4" /> New Poll</button>
      <div className="space-y-3">
        {polls?.map((p) => (
          <div key={p.id} className="rounded-2xl border border-border bg-surface p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">{p.question}</div>
              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mt-1">
                {(p.options as string[]).join(" · ")}
              </div>
            </div>
            <button onClick={() => toggle.mutate(p)} className={`text-xs px-3 py-1.5 rounded-lg font-semibold ${p.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-white/5 text-muted-foreground"}`}>
              {p.is_active ? "Active" : "Closed"}
            </button>
            <button onClick={() => remove.mutate(p.id)} className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function QotdAdmin() {
  const qc = useQueryClient();
  const { data: items } = useQuery({
    queryKey: ["admin_qotd"],
    queryFn: async () => (await supabase.from("qotd_questions").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });
  const create = useMutation({
    mutationFn: async () => {
      const body = window.prompt("Question of the Day?")?.trim();
      if (!body) return;
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("qotd_questions").insert({ body, asker_id: u.user!.id, status: "submitted" });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin_qotd"] }); toast.success("Question added"); },
  });
  const feature = useMutation({
    mutationFn: async (id: string) => {
      // close all featured, then feature one
      await supabase.from("qotd_questions").update({ status: "closed" }).eq("status", "featured");
      const { error } = await supabase.from("qotd_questions").update({ status: "featured" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin_qotd"] }); toast.success("Featured"); },
  });
  return (
    <div>
      <button onClick={() => create.mutate()} className="mb-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"><Plus className="size-4" /> New QOTD</button>
      <div className="space-y-2">
        {items?.map((q) => (
          <div key={q.id} className="rounded-2xl border border-border bg-surface p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-sm">{q.body}</div>
              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mt-1">{q.status}</div>
            </div>
            <button onClick={() => feature.mutate(q.id)} className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 font-semibold">
              <Star className="size-3.5" /> Feature
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersAdmin() {
  const qc = useQueryClient();
  const { data: profiles } = useQuery({
    queryKey: ["admin_profiles"],
    queryFn: async () => {
      const { data: profs } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100);
      if (!profs) return [];
      const ids = profs.map((p) => p.id);
      const { data: wallets } = await supabase.from("user_wallets").select("user_id,np_balance").in("user_id", ids);
      const map = new Map((wallets ?? []).map((w) => [w.user_id, w.np_balance]));
      return profs.map((p) => ({ ...p, np_balance: map.get(p.id) ?? 0 }));
    },
  });

  async function award(p: any) {
    const raw = window.prompt(`Award NP to @${p.username} (positive = give, negative = take):`, "100");
    if (!raw) return;
    const delta = parseInt(raw, 10);
    if (Number.isNaN(delta)) return toast.error("Invalid number");
    const reason = window.prompt("Reason:", "admin grant") || "admin grant";
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("np_ledger").insert({ user_id: p.id, delta, reason: `${reason} (by ${u.user?.email})` });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin_profiles"] });
    qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success(`${delta >= 0 ? "+" : ""}${delta} NP → @${p.username}`);
  }
  async function togglePrime(p: any) {
    const { error } = await supabase.from("profiles").update({ is_prime: !p.is_prime }).eq("id", p.id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin_profiles"] });
    toast.success(`@${p.username} Prime: ${!p.is_prime}`);
  }

  return (
    <div className="space-y-2">
      {profiles?.map((p) => (
        <div key={p.id} className="rounded-2xl border border-border bg-surface p-4 flex items-center gap-4">
          <NexusAvatar user={p} size="md" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate flex items-center gap-2">
              {p.display_name}
              {p.is_prime && <Crown className="size-3 text-primary" />}
            </div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest truncate">@{p.username} · {p.np_balance.toLocaleString()} NP</div>
          </div>
          <button onClick={() => award(p)} className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 font-semibold">
            <Coins className="size-3.5" /> NP
          </button>
          <button onClick={() => togglePrime(p)} className={`inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-semibold ${p.is_prime ? "bg-primary/15 text-primary" : "bg-white/5 hover:bg-white/10"}`}>
            <Crown className="size-3.5" /> {p.is_prime ? "Prime" : "Grant"}
          </button>
        </div>
      ))}
    </div>
  );
}
