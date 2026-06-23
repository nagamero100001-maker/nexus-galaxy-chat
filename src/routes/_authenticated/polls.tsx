import { createFileRoute } from "@tanstack/react-router";
import { ListChecks, Plus, Trash2, Edit3, Save, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { polls as seedPolls, currentUser, type Poll } from "@/lib/nexus-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/polls")({
  head: () => ({ meta: [{ title: "Daily Polls — Nexus" }] }),
  component: PollsPage,
});

const MAX_POLLS = 10;
const isAdmin = true; // mock; would be has_role(uid, 'admin')

function PollsPage() {
  const [polls, setPolls] = useState<Poll[]>(seedPolls);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [adminMode, setAdminMode] = useState(false);

  function vote(pollId: string, idx: number) {
    setVotes((v) => ({ ...v, [pollId]: idx }));
    setPolls((ps) =>
      ps.map((p) =>
        p.id !== pollId
          ? p
          : { ...p, options: p.options.map((o, i) => (i === idx ? { ...o, votes: o.votes + 1 } : o)) },
      ),
    );
  }

  function addPoll() {
    if (polls.length >= MAX_POLLS) {
      toast.error(`Max ${MAX_POLLS} polls. Remove one first.`);
      return;
    }
    setPolls((p) => [
      ...p,
      { id: `p_${Date.now()}`, question: "New poll question", options: [{ label: "Yes", votes: 0 }, { label: "No", votes: 0 }], closesIn: "1d" },
    ]);
  }

  return (
    <AppShell>
      <PageHeader
        title="Daily Polls"
        subtitle={`${polls.length} / ${MAX_POLLS} active · admin-curated`}
        icon={<ListChecks className="size-5" />}
        actions={
          isAdmin && (
            <>
              <button
                onClick={() => setAdminMode((m) => !m)}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors",
                  adminMode ? "bg-primary text-primary-foreground" : "bg-white/5 hover:bg-white/10",
                )}
              >
                <Edit3 className="size-3.5" /> {adminMode ? "Done" : "Admin"}
              </button>
              {adminMode && (
                <button onClick={addPoll} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold">
                  <Plus className="size-3.5" /> Poll
                </button>
              )}
            </>
          )
        }
      />

      <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 gap-5">
        {polls.map((poll) => (
          <PollCard
            key={poll.id}
            poll={poll}
            voted={votes[poll.id]}
            adminMode={adminMode}
            onVote={(i) => vote(poll.id, i)}
            onDelete={() => setPolls((p) => p.filter((x) => x.id !== poll.id))}
            onUpdate={(updated) => setPolls((p) => p.map((x) => (x.id === poll.id ? updated : x)))}
          />
        ))}
      </div>
    </AppShell>
  );
}

function PollCard({
  poll,
  voted,
  adminMode,
  onVote,
  onDelete,
  onUpdate,
}: {
  poll: Poll;
  voted?: number;
  adminMode: boolean;
  onVote: (i: number) => void;
  onDelete: () => void;
  onUpdate: (p: Poll) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(poll);
  const total = poll.options.reduce((s, o) => s + o.votes, 0) || 1;

  if (editing) {
    return (
      <div className="rounded-3xl p-6 bg-surface border border-primary/30 space-y-3">
        <input
          value={draft.question}
          onChange={(e) => setDraft({ ...draft, question: e.target.value })}
          className="w-full bg-background/40 rounded-xl px-3 py-2 text-sm font-semibold outline-none border border-border focus:border-primary/40"
        />
        {draft.options.map((opt, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={opt.label}
              onChange={(e) => setDraft({ ...draft, options: draft.options.map((o, idx) => (idx === i ? { ...o, label: e.target.value } : o)) })}
              className="flex-1 bg-background/40 rounded-lg px-3 py-1.5 text-sm outline-none border border-border"
            />
            <button onClick={() => setDraft({ ...draft, options: draft.options.filter((_, idx) => idx !== i) })} className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg">
              <X className="size-4" />
            </button>
          </div>
        ))}
        <button
          onClick={() => setDraft({ ...draft, options: [...draft.options, { label: "New option", votes: 0 }] })}
          className="text-xs text-primary font-semibold"
        >
          + Add option
        </button>
        <div className="flex gap-2 pt-2 border-t border-border">
          <button
            onClick={() => {
              onUpdate(draft);
              setEditing(false);
              toast.success("Poll updated");
            }}
            className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center justify-center gap-1"
          >
            <Save className="size-3.5" /> Save
          </button>
          <button onClick={() => { setDraft(poll); setEditing(false); }} className="px-3 py-2 rounded-lg bg-white/5 text-xs">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl p-6 bg-surface border border-border hover:border-primary/30 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <h3 className="font-display font-bold text-lg leading-tight pr-2">{poll.question}</h3>
        <span className="text-[10px] font-mono uppercase tracking-widest text-primary shrink-0">closes {poll.closesIn}</span>
      </div>
      <div className="space-y-2 mb-4">
        {poll.options.map((opt, i) => {
          const pct = Math.round((opt.votes / total) * 100);
          const isVoted = voted === i;
          const showResults = voted !== undefined;
          return (
            <button
              key={i}
              onClick={() => voted === undefined && onVote(i)}
              disabled={voted !== undefined}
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
                <span className={cn("font-medium", isVoted && "text-foreground")}>{opt.label}</span>
                {showResults && <span className="font-mono text-xs text-muted-foreground">{pct}%</span>}
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
        <span>{total} votes</span>
        {adminMode && (
          <div className="flex gap-1">
            <button onClick={() => setEditing(true)} className="p-1.5 rounded-lg hover:bg-white/5"><Edit3 className="size-3.5" /></button>
            <button onClick={onDelete} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"><Trash2 className="size-3.5" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
