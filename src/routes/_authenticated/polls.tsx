import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { ListChecks } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-current-user";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/polls")({
  head: () => ({ meta: [{ title: "Daily Polls — Nexus" }] }),
  component: PollsPage,
});

function PollsPage() {
  const { data: polls } = useQuery({
    queryKey: ["polls"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("polls")
        .select("id,question,options,is_active,created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <AppShell>
      <PageHeader title="Daily Polls" subtitle={`${polls?.length ?? 0} active · admin-curated`} icon={<ListChecks className="size-5" />} />
      <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 gap-5">
        {!polls?.length && (
          <div className="col-span-full text-center py-16 text-sm text-muted-foreground">No polls yet. Admin will post some soon.</div>
        )}
        {polls?.map((p) => <PollCard key={p.id} poll={p} />)}
      </div>
    </AppShell>
  );
}

function PollCard({ poll }: { poll: any }) {
  const { user } = useAuthUser();
  const qc = useQueryClient();

  const { data: myVoteRow } = useQuery({
    queryKey: ["poll_my_vote", poll.id, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("poll_votes").select("option_index").eq("poll_id", poll.id).eq("user_id", user!.id).maybeSingle();
      return data ?? null;
    },
  });
  const { data: countsRaw } = useQuery({
    queryKey: ["poll_counts", poll.id],
    queryFn: async () => {
      const { data } = await supabase.rpc("poll_vote_counts", { p_poll_id: poll.id });
      return (data ?? []) as { option_index: number; votes: number }[];
    },
  });
  const myVote = myVoteRow?.option_index;
  const counts: number[] = (poll.options as string[]).map((_, i) => Number(countsRaw?.find((c) => c.option_index === i)?.votes ?? 0));
  const total = counts.reduce((a, b) => a + b, 0) || 1;

  const cast = useMutation({
    mutationFn: async (idx: number) => {
      if (!user) return;
      const { error } = await supabase.from("poll_votes").insert({ poll_id: poll.id, user_id: user.id, option_index: idx });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["poll_my_vote", poll.id] });
      qc.invalidateQueries({ queryKey: ["poll_counts", poll.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Vote failed"),
  });

  const showResults = myVote !== undefined;

  return (
    <div className="rounded-3xl p-6 bg-surface border border-border hover:border-primary/30 transition-colors">
      <h3 className="font-display font-bold text-lg leading-tight mb-4">{poll.question}</h3>
      <div className="space-y-2 mb-3">
        {(poll.options as string[]).map((opt, i) => {
          const pct = Math.round((counts[i] / total) * 100);
          const isVoted = myVote === i;
          return (
            <button
              key={i}
              onClick={() => !showResults && cast.mutate(i)}
              disabled={showResults || cast.isPending}
              className={cn(
                "relative w-full text-left rounded-xl border overflow-hidden transition-all",
                showResults ? "cursor-default" : "hover:border-primary/40 hover:bg-white/5",
                isVoted ? "border-primary bg-primary/5" : "border-border",
              )}
            >
              {showResults && (
                <div
                  className={cn("absolute inset-y-0 left-0 transition-all duration-700", isVoted ? "bg-primary/25" : "bg-white/5")}
                  style={{ width: `${pct}%` }}
                />
              )}
              <div className="relative flex items-center justify-between px-4 py-3 text-sm">
                <span className="font-medium">{opt}</span>
                {showResults && <span className="font-mono text-xs text-muted-foreground">{pct}%</span>}
              </div>
            </button>
          );
        })}
      </div>
      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{total === 1 && counts.every((c) => c === 0) ? 0 : total} votes</div>
    </div>
  );
}
