import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useMemo, useRef, useState, useEffect } from "react";
import { MessageSquare, Phone, Video, Image as ImageIcon, FileUp, Smile, Send, MoreHorizontal, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/nexus/AppShell";
import { PageHeader } from "@/components/nexus/PageHeader";
import { NexusAvatar } from "@/components/nexus/Avatar";
import { dmThreads, users, currentUser, type Message } from "@/lib/nexus-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dms")({
  head: () => ({ meta: [{ title: "Messages — Nexus" }] }),
  component: DMsPage,
});

function DMsPage() {
  const [activeId, setActiveId] = useState(dmThreads[0].id);
  const active = dmThreads.find((t) => t.id === activeId)!;
  const peer = users[active.userId];

  return (
    <AppShell>
      <div className="flex h-full">
        {/* Thread list */}
        <div className="w-72 shrink-0 border-r border-border flex flex-col bg-sidebar/40">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="font-display font-bold text-sm uppercase tracking-widest text-muted-foreground">Direct</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {dmThreads.map((t) => {
              const u = users[t.userId];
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
                  <NexusAvatar user={u} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate flex items-center gap-1.5">
                      {u.displayName}
                      <span className="text-[10px] text-muted-foreground font-mono">@{u.username}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">{t.lastMessage}</div>
                  </div>
                  {t.unread > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">{t.unread}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation */}
        <Conversation key={active.id} thread={active} peer={peer} />
      </div>
    </AppShell>
  );
}

function Conversation({ thread, peer }: { thread: (typeof dmThreads)[number]; peer: (typeof users)[string] }) {
  const [messages, setMessages] = useState<Message[]>(thread.messages);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function send() {
    const v = draft.trim();
    if (!v) return;
    setMessages((m) => [
      ...m,
      { id: `m_${Date.now()}`, authorId: currentUser.id, body: v, ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
    ]);
    setDraft("");
  }

  return (
    <section className="flex-1 min-w-0 flex flex-col">
      <PageHeader
        title={peer.displayName}
        subtitle={
          <span className="flex items-center gap-2">
            <span className="font-mono">@{peer.username}</span>
            <span className="size-1 rounded-full bg-muted-foreground/40" />
            <span className="inline-flex items-center gap-1 text-emerald-400"><ShieldCheck className="size-3" /> end-to-end · admin-auditable</span>
          </span>
        }
        actions={
          <>
            <button onClick={() => toast("Voice call started", { description: `Calling ${peer.displayName}…` })} className="size-10 rounded-xl grid place-items-center bg-white/5 hover:bg-white/10 transition-colors">
              <Phone className="size-4" />
            </button>
            <button onClick={() => toast("Video call started", { description: `Calling ${peer.displayName}…` })} className="size-10 rounded-xl grid place-items-center bg-white/5 hover:bg-white/10 transition-colors">
              <Video className="size-4" />
            </button>
            <button className="size-10 rounded-xl grid place-items-center bg-white/5 hover:bg-white/10 transition-colors">
              <MoreHorizontal className="size-4" />
            </button>
          </>
        }
      />

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
        <div className="text-center text-[10px] font-mono uppercase tracking-widest text-muted-foreground py-4">— Beginning of conversation —</div>
        {messages.map((m) => {
          const author = users[m.authorId];
          const isMe = m.authorId === currentUser.id;
          return (
            <div key={m.id} className={cn("flex gap-4 animate-float-up", isMe && "flex-row-reverse")}>
              <NexusAvatar user={author} size="md" showStatus={false} />
              <div className={cn("max-w-[55%]", isMe && "items-end flex flex-col")}>
                <div className={cn("flex items-baseline gap-2 mb-1", isMe && "flex-row-reverse")}>
                  <span className="font-semibold text-sm" style={isMe ? { color: currentUser.color } : undefined}>
                    {author.displayName}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">{m.ts}</span>
                </div>
                <div
                  className={cn(
                    "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                    isMe
                      ? "bg-primary text-primary-foreground rounded-tr-md"
                      : "bg-surface-elevated border border-border rounded-tl-md",
                  )}
                >
                  {m.body}
                  {m.attachment && (
                    <div className="mt-2 flex items-center gap-2 text-xs rounded-lg bg-black/20 px-3 py-2">
                      <ImageIcon className="size-4" />
                      <span className="font-mono">{m.attachment.label}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Composer */}
      <div className="px-8 pb-6">
        <div className="rounded-2xl bg-surface border border-border focus-within:border-primary/40 transition-all p-3">
          <div className="flex items-center gap-1 pb-2 border-b border-border/50 mb-2">
            <ComposerBtn icon={<ImageIcon className="size-4" />} label="Image" />
            <ComposerBtn icon={<FileUp className="size-4" />} label="File" />
            <ComposerBtn icon={<Smile className="size-4" />} label="GIF" />
            <div className="ml-auto text-[10px] font-mono uppercase tracking-widest text-primary/70 px-2">
              {currentUser.isPrime && "✦ custom color"}
            </div>
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder={`Message @${peer.username}`}
              className="flex-1 bg-transparent resize-none outline-none text-sm py-2 px-2 placeholder:text-muted-foreground/60"
            />
            <button
              onClick={send}
              disabled={!draft.trim()}
              className="size-10 rounded-xl grid place-items-center bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:bg-muted disabled:text-muted-foreground transition-all hover:-translate-y-0.5"
            >
              <Send className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ComposerBtn({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
      {icon} <span className="font-medium">{label}</span>
    </button>
  );
}
