import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Phone, Image as ImageIcon, Send, Search, Plus } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser, useProfile } from "@/hooks/use-current-user";
import { useVoiceCall } from "@/lib/voice-call";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dms")({
  head: () => ({ meta: [{ title: "Messages — Nexus" }] }),
  component: DMsPage,
});

type Thread = {
  id: string;
  user_a: string;
  user_b: string;
  created_at: string;
  peer: { id: string; username: string; display_name: string; avatar_url: string | null; is_prime: boolean; custom_color: string | null };
};

function DMsPage() {
  const { user } = useAuthUser();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const qc = useQueryClient();

  const { data: threads } = useQuery({
    queryKey: ["dm_threads", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Thread[]> => {
      const { data: t, error } = await supabase
        .from("dm_threads")
        .select("*")
        .or(`user_a.eq.${user!.id},user_b.eq.${user!.id}`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const ids = (t ?? []).map((row) => (row.user_a === user!.id ? row.user_b : row.user_a));
      if (!ids.length) return [];
      const { data: profiles } = await supabase.from("profiles").select("id,username,display_name,avatar_url,is_prime,custom_color").in("id", ids);
      const map = new Map(profiles?.map((p) => [p.id, p]) ?? []);
      return (t ?? []).map((row) => ({
        ...row,
        peer: map.get(row.user_a === user!.id ? row.user_b : row.user_a) as Thread["peer"],
      })).filter((x) => x.peer);
    },
  });

  useEffect(() => {
    if (threads && threads.length && !activeId) setActiveId(threads[0].id);
  }, [threads, activeId]);

  const active = threads?.find((t) => t.id === activeId) ?? null;

  return (
    <AppShell>
      <div className="flex h-full">
        <div className="w-72 shrink-0 border-r border-border flex flex-col bg-sidebar/40">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display font-bold text-sm uppercase tracking-widest text-muted-foreground">Direct</h2>
            <button onClick={() => setShowNew(true)} className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20" title="New DM">
              <Plus className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {!threads?.length && (
              <div className="text-xs text-muted-foreground text-center px-4 py-10">
                No conversations yet. <button className="text-primary font-semibold" onClick={() => setShowNew(true)}>Start one</button>.
              </div>
            )}
            {threads?.map((t) => {
              const isActive = t.id === activeId;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveId(t.id)}
                  className={cn(
                    "w-full flex items-center gap-3 p-2.5 rounded-xl transition-all text-left",
                    isActive ? "bg-primary/10 border border-primary/20" : "hover:bg-white/5 border border-transparent",
                  )}
                >
                  <NexusAvatar user={t.peer} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{t.peer.display_name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">@{t.peer.username}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {active ? <Conversation key={active.id} thread={active} /> : (
          <div className="flex-1 grid place-items-center text-sm text-muted-foreground">Pick a conversation</div>
        )}
      </div>

      {showNew && (
        <NewDMDialog
          onClose={() => setShowNew(false)}
          onCreated={(threadId) => {
            qc.invalidateQueries({ queryKey: ["dm_threads"] });
            setActiveId(threadId);
            setShowNew(false);
          }}
        />
      )}
    </AppShell>
  );
}

function Conversation({ thread }: { thread: Thread }) {
  const { user } = useAuthUser();
  const { data: profile } = useProfile();
  const { startCall } = useVoiceCall();
  const [draft, setDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const { data: messages } = useQuery({
    queryKey: ["dm_messages", thread.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dm_messages")
        .select("*")
        .eq("thread_id", thread.id)
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel(`dm:${thread.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dm_messages", filter: `thread_id=eq.${thread.id}` }, () => {
        qc.invalidateQueries({ queryKey: ["dm_messages", thread.id] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [thread.id, qc]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = useMutation({
    mutationFn: async ({ body, attachments }: { body: string; attachments: unknown[] }) => {
      if (!user) return;
      const { error } = await supabase.from("dm_messages").insert({ thread_id: thread.id, sender_id: user.id, body, attachments: attachments as never });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      qc.invalidateQueries({ queryKey: ["dm_messages", thread.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to send"),
  });

  async function pickFile() { fileRef.current?.click(); }
  async function onFile(ev: React.ChangeEvent<HTMLInputElement>) {
    const f = ev.target.files?.[0];
    ev.target.value = "";
    if (!f || !user) return;
    setUploading(true);
    try {
      const ext = f.name.split(".").pop() || "bin";
      const path = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("nexus-media").upload(path, f);
      if (error) throw error;
      const { data: signed } = await supabase.storage.from("nexus-media").createSignedUrl(path, 60 * 60 * 24 * 365);
      const url = signed?.signedUrl ?? "";
      const kind = f.type.startsWith("image/") ? "image" : f.type.startsWith("video/") ? "video" : "file";
      await send.mutateAsync({ body: "", attachments: [{ kind, url, name: f.name, mime: f.type, size: f.size }] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="flex-1 min-w-0 flex flex-col">
      <PageHeader
        title={thread.peer.display_name}
        subtitle={<span className="font-mono">@{thread.peer.username}</span>}
        actions={
          <button
            onClick={() => toast("Voice call lobby", { description: "Voice presence will join when both users are online (beta)." })}
            className="size-10 rounded-xl grid place-items-center bg-white/5 hover:bg-white/10 transition-colors"
          >
            <Phone className="size-4" />
          </button>
        }
      />

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-6 space-y-5">
        {!messages?.length && (
          <div className="text-center text-xs text-muted-foreground py-12">No messages yet — say hi.</div>
        )}
        {messages?.map((m) => {
          const isMe = m.sender_id === user?.id;
          const author = isMe ? profile : thread.peer;
          const atts = Array.isArray(m.attachments) ? m.attachments as Array<{ kind: string; url: string; name: string }> : [];
          return (
            <div key={m.id} className={cn("flex gap-3", isMe && "flex-row-reverse")}>
              <NexusAvatar user={author ?? undefined} size="md" />
              <div className={cn("max-w-[60%]", isMe && "items-end flex flex-col")}>
                <div className={cn("flex items-baseline gap-2 mb-1", isMe && "flex-row-reverse")}>
                  <span className="font-semibold text-sm" style={isMe && profile?.custom_color ? { color: profile.custom_color } : undefined}>
                    {author?.display_name}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div
                  className={cn(
                    "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words",
                    isMe ? "bg-primary text-primary-foreground rounded-tr-md" : "bg-surface-elevated border border-border rounded-tl-md",
                  )}
                >
                  {m.body}
                  {atts.map((a, i) => (
                    <div key={i} className="mt-2">
                      {a.kind === "image" ? (
                        <a href={a.url} target="_blank" rel="noreferrer"><img src={a.url} alt={a.name} className="rounded-xl max-w-xs max-h-72" /></a>
                      ) : a.kind === "video" ? (
                        <video src={a.url} controls className="rounded-xl max-w-xs max-h-72" />
                      ) : (
                        <a href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs rounded-lg bg-black/20 px-3 py-2 hover:bg-black/30">
                          <ImageIcon className="size-4" /> <span className="font-mono">{a.name}</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-8 pb-6">
        <div className="rounded-2xl bg-surface border border-border focus-within:border-primary/40 transition-all p-3">
          <div className="flex items-end gap-2">
            <button onClick={pickFile} disabled={uploading} className="size-9 rounded-xl grid place-items-center bg-white/5 hover:bg-white/10">
              <ImageIcon className="size-4" />
            </button>
            <input ref={fileRef} type="file" hidden onChange={onFile} accept="image/*,video/*,.pdf,.zip,.gif" />
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (draft.trim()) send.mutate({ body: draft.trim(), attachments: [] });
                }
              }}
              rows={1}
              placeholder={uploading ? "Uploading…" : `Message @${thread.peer.username}`}
              className="flex-1 bg-transparent resize-none outline-none text-sm py-2 px-2 placeholder:text-muted-foreground/60"
            />
            <button
              onClick={() => draft.trim() && send.mutate({ body: draft.trim(), attachments: [] })}
              disabled={!draft.trim() || send.isPending}
              className="size-10 rounded-xl grid place-items-center bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-all"
            >
              <Send className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function NewDMDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { user } = useAuthUser();
  const [q, setQ] = useState("");
  const { data: results } = useQuery({
    queryKey: ["userSearch", q],
    enabled: q.length >= 2,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url,is_prime,custom_color")
        .ilike("username", `%${q.toLowerCase()}%`)
        .neq("id", user?.id ?? "")
        .limit(10);
      return data ?? [];
    },
  });

  async function startWith(peerId: string) {
    if (!user) return;
    const [a, b] = [user.id, peerId].sort();
    const { data: existing } = await supabase
      .from("dm_threads")
      .select("id")
      .eq("user_a", a)
      .eq("user_b", b)
      .maybeSingle();
    if (existing) return onCreated(existing.id);
    const { data, error } = await supabase.from("dm_threads").insert({ user_a: a, user_b: b }).select("id").single();
    if (error) return toast.error(error.message);
    onCreated(data.id);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl glass-strong border border-border p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display font-bold text-lg mb-4">Start a conversation</h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by @username"
            className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-background/40 border border-border outline-none focus:border-primary/40"
          />
        </div>
        <div className="mt-4 max-h-80 overflow-y-auto space-y-1">
          {q.length < 2 && <div className="text-xs text-muted-foreground px-2 py-6 text-center">Type at least 2 characters.</div>}
          {q.length >= 2 && results?.length === 0 && (
            <div className="text-xs text-muted-foreground px-2 py-6 text-center">No users found.</div>
          )}
          {results?.map((p) => (
            <button key={p.id} onClick={() => startWith(p.id)} className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 text-left">
              <NexusAvatar user={p} size="md" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{p.display_name}</div>
                <div className="text-[10px] font-mono text-muted-foreground truncate">@{p.username}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
