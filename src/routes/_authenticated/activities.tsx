import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Sparkles, Trophy, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser, useProfile } from "@/hooks/use-current-user";

export const Route = createFileRoute("/_authenticated/activities")({
  head: () => ({ meta: [{ title: "Activities — Nexus" }] }),
  component: ActivitiesPage,
});

function ActivitiesPage() {
  const { user } = useAuthUser();
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const [answer, setAnswer] = useState("");

  const { data: qotd } = useQuery({
    queryKey: ["qotd_current"],
    queryFn: async () => {
      const { data } = await supabase
        .from("qotd_questions")
        .select("*")
        .eq("status", "featured")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const { data: answers } = useQuery({
    queryKey: ["qotd_answers", qotd?.id],
    enabled: !!qotd?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("qotd_answers")
        .select("*, responder:profiles!qotd_answers_responder_id_fkey(id,username,display_name,avatar_url,is_prime,custom_color)")
        .eq("question_id", qotd!.id)
        .order("votes", { ascending: false });
      return data ?? [];
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!qotd || !user) return;
      const v = answer.trim();
      if (!v) return;
      const { error } = await supabase.from("qotd_answers").insert({ question_id: qotd.id, responder_id: user.id, body: v });
      if (error) throw error;
    },
    onSuccess: () => {
      setAnswer("");
      qc.invalidateQueries({ queryKey: ["qotd_answers", qotd?.id] });
      toast.success("Answer submitted");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't submit"),
  });

  return (
    <AppShell>
      <PageHeader title="Activities" subtitle="Question of the Day · vote on top answers" icon={<Sparkles className="size-5" />} />

      <div className="flex-1 overflow-y-auto p-8">
        {!qotd ? (
          <div className="text-center py-20 text-sm text-muted-foreground">
            No Question of the Day yet. Admins post one daily.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="relative rounded-3xl p-8 overflow-hidden border border-primary/20" style={{ background: "var(--gradient-glass)" }}>
                <div className="absolute -top-20 -left-10 size-64 rounded-full bg-primary/20 blur-3xl" />
                <div className="relative">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Question of the Day</span>
                  <h2 className="font-display text-2xl font-bold leading-tight text-pretty max-w-2xl mt-3">{qotd.body}</h2>

                  <div className="mt-6 flex items-start gap-3">
                    <NexusAvatar user={profile ?? undefined} size="md" />
                    <div className="flex-1 rounded-2xl bg-background/40 border border-border focus-within:border-primary/40 transition-colors p-3">
                      <textarea
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        rows={2}
                        placeholder="Compose your answer"
                        className="w-full bg-transparent resize-none outline-none text-sm placeholder:text-muted-foreground/60"
                      />
                      <div className="flex items-center justify-end mt-2">
                        <button
                          onClick={() => submit.mutate()}
                          disabled={!answer.trim() || submit.isPending}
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
                <h3 className="font-display font-bold text-lg mb-3">Leaderboard</h3>
                <div className="space-y-2">
                  {answers?.length === 0 && (
                    <div className="text-xs text-muted-foreground py-8 text-center">No answers yet. Be the first.</div>
                  )}
                  {answers?.map((a, i) => (
                    <AnswerRow key={a.id} answer={a} rank={i + 1} />
                  ))}
                </div>
              </div>
            </div>

            <aside className="space-y-3">
              <div className="rounded-2xl border border-border p-5 bg-surface">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-2">How it works</div>
                <ul className="text-sm text-muted-foreground space-y-2 leading-relaxed">
                  <li>· Admins post one question daily.</li>
                  <li>· Anyone can answer.</li>
                  <li>· Community vote sorts the leaderboard.</li>
                  <li>· Top picks may earn Prime perks.</li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function AnswerRow({ answer, rank }: { answer: any; rank: number }) {
  const { user } = useAuthUser();
  const qc = useQueryClient();
  const [voted, setVoted] = useState(false);
  async function upvote() {
    if (!user || voted) return;
    setVoted(true);
    const { error } = await supabase.from("qotd_answers").update({ votes: (answer.votes ?? 0) + 1 }).eq("id", answer.id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["qotd_answers"] });
  }
  return (
    <div className="flex items-start gap-4 p-4 rounded-2xl bg-surface border border-border hover:border-primary/30 transition-colors">
      <div className="flex flex-col items-center gap-1 w-12">
        <div className="text-2xl font-display font-extrabold text-shimmer">{rank}</div>
        <div className="text-[9px] font-mono uppercase text-muted-foreground">rank</div>
      </div>
      <NexusAvatar user={answer.responder} size="md" />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="font-semibold text-sm">{answer.responder?.display_name}</span>
          <span className="text-[10px] font-mono text-muted-foreground">@{answer.responder?.username}</span>
        </div>
        <p className="text-sm text-foreground/85 leading-relaxed">{answer.body}</p>
      </div>
      <button onClick={upvote} disabled={voted} className="flex flex-col items-end gap-1 text-xs font-mono font-bold text-primary disabled:opacity-50">
        <Trophy className="size-3.5 text-amber-400" />
        {answer.votes ?? 0}
      </button>
    </div>
  );
}
