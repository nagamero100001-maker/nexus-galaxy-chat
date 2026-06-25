import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser, useProfile } from "@/hooks/use-current-user";

type Peer = { id: string; display_name: string; username: string; avatar_url: string | null };
type CallState =
  | { phase: "idle" }
  | { phase: "ringing-out"; peer: Peer; threadId: string }
  | { phase: "ringing-in"; peer: Peer; threadId: string }
  | { phase: "connecting"; peer: Peer; threadId: string; role: "caller" | "callee" }
  | { phase: "in-call"; peer: Peer; threadId: string; startedAt: number };

type Ctx = {
  state: CallState;
  muted: boolean;
  remoteAudio: HTMLAudioElement | null;
  startCall: (peer: Peer, threadId: string) => Promise<void>;
  accept: () => Promise<void>;
  decline: () => void;
  hangup: () => void;
  toggleMute: () => void;
};

const VoiceCallContext = createContext<Ctx | null>(null);

const ICE: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function VoiceCallProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser();
  const { data: profile } = useProfile();
  const [state, setState] = useState<CallState>({ phase: "idle" });
  const [muted, setMuted] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const callChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  // remote audio sink
  useEffect(() => {
    const a = document.createElement("audio");
    a.autoplay = true;
    a.setAttribute("playsinline", "true");
    document.body.appendChild(a);
    remoteAudioRef.current = a;
    return () => { a.remove(); remoteAudioRef.current = null; };
  }, []);

  const cleanup = useCallback(() => {
    pcRef.current?.getSenders().forEach((s) => s.track?.stop());
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (callChannelRef.current) {
      void supabase.removeChannel(callChannelRef.current);
      callChannelRef.current = null;
    }
    pendingIceRef.current = [];
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    setMuted(false);
  }, []);

  const hangup = useCallback(() => {
    if (state.phase === "in-call" || state.phase === "connecting" || state.phase === "ringing-out") {
      // notify peer
      const peerId = state.peer.id;
      supabase.channel(`user:${peerId}`).send({ type: "broadcast", event: "call", payload: { kind: "hangup", from: user?.id } }).catch(() => {});
    }
    cleanup();
    setState({ phase: "idle" });
  }, [state, user?.id, cleanup]);

  // Personal channel: listen for incoming invites + hangups
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`user:${user.id}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "call" }, ({ payload }) => {
        const p = payload as { kind: string; peer?: Peer; threadId?: string; from?: string };
        if (p.kind === "invite" && p.peer && p.threadId) {
          setState((s) => (s.phase === "idle" ? { phase: "ringing-in", peer: p.peer!, threadId: p.threadId! } : s));
        } else if (p.kind === "decline") {
          setState((s) => s.phase === "ringing-out" ? (toast("Call declined"), cleanup(), { phase: "idle" }) : s);
        } else if (p.kind === "hangup") {
          setState((s) => {
            if (s.phase === "idle") return s;
            toast("Call ended");
            cleanup();
            return { phase: "idle" };
          });
        }
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [user, cleanup]);

  async function setupPC(threadId: string, role: "caller" | "callee", peer: Peer) {
    const pc = new RTCPeerConnection(ICE);
    pcRef.current = pc;

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    localStreamRef.current = stream;
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));

    pc.ontrack = (ev) => {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = ev.streams[0];
        remoteAudioRef.current.play().catch(() => {});
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setState({ phase: "in-call", peer, threadId, startedAt: Date.now() });
      } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected" || pc.connectionState === "closed") {
        // peer-initiated hangup will arrive on user channel; just cleanup locally
      }
    };

    const ch = supabase.channel(`call:${threadId}`, { config: { broadcast: { self: false } } });
    callChannelRef.current = ch;

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        ch.send({ type: "broadcast", event: "signal", payload: { kind: "ice", candidate: ev.candidate.toJSON(), from: user!.id } });
      }
    };

    ch.on("broadcast", { event: "signal" }, async ({ payload }) => {
      const p = payload as { kind: string; from: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
      if (p.from === user!.id) return;
      if (p.kind === "offer" && role === "callee" && p.sdp) {
        await pc.setRemoteDescription(p.sdp);
        for (const c of pendingIceRef.current) await pc.addIceCandidate(c).catch(() => {});
        pendingIceRef.current = [];
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        ch.send({ type: "broadcast", event: "signal", payload: { kind: "answer", sdp: answer, from: user!.id } });
      } else if (p.kind === "answer" && role === "caller" && p.sdp) {
        await pc.setRemoteDescription(p.sdp);
        for (const c of pendingIceRef.current) await pc.addIceCandidate(c).catch(() => {});
        pendingIceRef.current = [];
      } else if (p.kind === "ice" && p.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(p.candidate).catch(() => {});
        else pendingIceRef.current.push(p.candidate);
      }
    });

    await new Promise<void>((resolve) => {
      ch.subscribe((status) => { if (status === "SUBSCRIBED") resolve(); });
    });

    return pc;
  }

  const startCall = useCallback(async (peer: Peer, threadId: string) => {
    if (!user || !profile) return;
    if (state.phase !== "idle") { toast.error("Already in a call"); return; }
    setState({ phase: "ringing-out", peer, threadId });
    try {
      // invite via peer's personal channel
      const inviteCh = supabase.channel(`user:${peer.id}`);
      await new Promise<void>((res) => inviteCh.subscribe((s) => s === "SUBSCRIBED" && res()));
      await inviteCh.send({
        type: "broadcast",
        event: "call",
        payload: {
          kind: "invite",
          threadId,
          peer: { id: user.id, display_name: profile.display_name, username: profile.username, avatar_url: profile.avatar_url },
        },
      });
      void supabase.removeChannel(inviteCh);

      setState({ phase: "connecting", peer, threadId, role: "caller" });
      const pc = await setupPC(threadId, "caller", peer);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      callChannelRef.current?.send({ type: "broadcast", event: "signal", payload: { kind: "offer", sdp: offer, from: user.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start call");
      cleanup();
      setState({ phase: "idle" });
    }
  }, [user, profile, state.phase, cleanup]);

  const accept = useCallback(async () => {
    if (state.phase !== "ringing-in" || !user) return;
    const { peer, threadId } = state;
    setState({ phase: "connecting", peer, threadId, role: "callee" });
    try {
      await setupPC(threadId, "callee", peer);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Mic error");
      cleanup();
      setState({ phase: "idle" });
    }
  }, [state, user, cleanup]);

  const decline = useCallback(() => {
    if (state.phase !== "ringing-in") return;
    supabase.channel(`user:${state.peer.id}`).send({ type: "broadcast", event: "call", payload: { kind: "decline", from: user?.id } }).catch(() => {});
    cleanup();
    setState({ phase: "idle" });
  }, [state, user?.id, cleanup]);

  const toggleMute = useCallback(() => {
    const tracks = localStreamRef.current?.getAudioTracks() ?? [];
    const next = !muted;
    tracks.forEach((t) => (t.enabled = !next));
    setMuted(next);
  }, [muted]);

  const value = useMemo<Ctx>(() => ({
    state, muted, remoteAudio: remoteAudioRef.current,
    startCall, accept, decline, hangup, toggleMute,
  }), [state, muted, startCall, accept, decline, hangup, toggleMute]);

  return <VoiceCallContext.Provider value={value}>{children}</VoiceCallContext.Provider>;
}

export function useVoiceCall() {
  const ctx = useContext(VoiceCallContext);
  if (!ctx) throw new Error("VoiceCallProvider missing");
  return ctx;
}
