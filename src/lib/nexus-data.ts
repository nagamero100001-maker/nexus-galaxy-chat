// Mock data for the Nexus prototype. Will be replaced with Lovable Cloud-backed
// data in a follow-up iteration.

export type User = {
  id: string;
  username: string;
  displayName: string;
  status: "online" | "idle" | "dnd" | "offline";
  color: string; // hex/oklch accent for avatar
  badges: string[];
  isPrime: boolean;
};

export type Message = {
  id: string;
  authorId: string;
  body: string;
  ts: string; // HH:MM
  attachment?: { kind: "image" | "gif" | "file" | "video"; label: string };
};

export type DMThread = {
  id: string;
  userId: string;
  lastMessage: string;
  unread: number;
  messages: Message[];
};

export type Room = {
  id: string;
  name: string;
  topic: string;
  hostId: string;
  participants: string[];
  capacity: number;
  isLive: boolean;
};

export type Activity = {
  id: string;
  kind: "event" | "qotd";
  title: string;
  description: string;
  at?: string;
  responses?: { userId: string; body: string; aiRank: number }[];
};

export type Poll = {
  id: string;
  question: string;
  options: { label: string; votes: number }[];
  closesIn: string;
};

export type Game = {
  id: string;
  title: string;
  tag: string;
  players: number;
  gradient: string;
};

export type Reward = {
  id: string;
  title: string;
  description: string;
  cost: number;
  tier: "common" | "rare" | "prime";
  icon: string;
};

export const currentUser: User = {
  id: "u_me",
  username: "kaelo.vfx",
  displayName: "Kaelo",
  status: "online",
  color: "#a855f7",
  badges: ["founder", "early"],
  isPrime: true,
};

export const users: Record<string, User> = {
  u_me: currentUser,
  u_julian: { id: "u_julian", username: "julian", displayName: "Julian", status: "online", color: "#ec4899", badges: ["admin"], isPrime: true },
  u_aris: { id: "u_aris", username: "aris.vance", displayName: "Aris", status: "idle", color: "#22d3ee", badges: [], isPrime: false },
  u_lyra: { id: "u_lyra", username: "lyra.t", displayName: "Lyra", status: "online", color: "#f59e0b", badges: ["np-100k"], isPrime: true },
  u_vortex: { id: "u_vortex", username: "vortex", displayName: "Vortex", status: "dnd", color: "#10b981", badges: [], isPrime: false },
  u_nyx: { id: "u_nyx", username: "nyx", displayName: "Nyx", status: "online", color: "#8b5cf6", badges: [], isPrime: false },
  u_zane: { id: "u_zane", username: "zane", displayName: "Zane", status: "offline", color: "#f43f5e", badges: [], isPrime: false },
};

export const dmThreads: DMThread[] = [
  {
    id: "dm_julian",
    userId: "u_julian",
    lastMessage: "Have you checked the new Activity module?",
    unread: 2,
    messages: [
      { id: "m1", authorId: "u_julian", body: "Have you checked out the new Activity module? The AI-ranked QOTD answers are wild.", ts: "12:45" },
      { id: "m2", authorId: "u_me", body: "Just opened it — somebody hit Ethereal Tier this morning?", ts: "12:46" },
      { id: "m3", authorId: "u_julian", body: "Yeah, 500 NP prize. A few more wins and I'm at full Prime status.", ts: "12:47" },
      { id: "m4", authorId: "u_me", body: "Sending you the latest concept frames now.", ts: "12:49", attachment: { kind: "image", label: "concept_v3.png" } },
    ],
  },
  { id: "dm_lyra", userId: "u_lyra", lastMessage: "see you in The Lounge tonight", unread: 0, messages: [
    { id: "m1", authorId: "u_lyra", body: "see you in The Lounge tonight", ts: "11:02" },
  ] },
  { id: "dm_aris", userId: "u_aris", lastMessage: "sent a file", unread: 0, messages: [
    { id: "m1", authorId: "u_aris", body: "Here's the brief.", ts: "Yesterday", attachment: { kind: "file", label: "brief.pdf" } },
  ] },
  { id: "dm_nyx", userId: "u_nyx", lastMessage: "🔥🔥🔥", unread: 1, messages: [
    { id: "m1", authorId: "u_nyx", body: "🔥🔥🔥", ts: "10:11" },
  ] },
  { id: "dm_zane", userId: "u_zane", lastMessage: "gg", unread: 0, messages: [
    { id: "m1", authorId: "u_zane", body: "gg", ts: "Mon" },
  ] },
];

export const rooms: Room[] = [
  { id: "r_lounge", name: "The Lounge", topic: "late-night talk", hostId: "u_lyra", participants: ["u_lyra", "u_nyx", "u_julian"], capacity: 12, isLive: true },
  { id: "r_lab", name: "Design Lab", topic: "UI critique", hostId: "u_aris", participants: ["u_aris", "u_me"], capacity: 8, isLive: true },
  { id: "r_theory", name: "Theory Crafting", topic: "future of ranked AI", hostId: "u_vortex", participants: ["u_vortex"], capacity: 10, isLive: false },
  { id: "r_chill", name: "Chill Zone", topic: "lofi + chat", hostId: "u_julian", participants: ["u_julian", "u_zane", "u_nyx", "u_aris"], capacity: 20, isLive: true },
];

export const activities: Activity[] = [
  {
    id: "a_qotd",
    kind: "qotd",
    title: "Question of the Day",
    description: "What is the most futuristic piece of tech you actually own right now, and how does it change your daily flow?",
    responses: [
      { userId: "u_lyra", body: "My e-ink tablet — replaced 3 notebooks and made me actually finish thoughts.", aiRank: 96 },
      { userId: "u_julian", body: "Vision Pro for spatial design reviews. Changed how I evaluate proportion.", aiRank: 91 },
      { userId: "u_aris", body: "Smart ring — biometric data without the screen anxiety.", aiRank: 78 },
      { userId: "u_nyx", body: "my airpods lol", aiRank: 22 },
    ],
  },
  { id: "a_evt1", kind: "event", title: "Cloud Gaming Night", description: "Nexus-wide game night, drop into the lounge.", at: "Tonight · 9:00 PM" },
  { id: "a_evt2", kind: "event", title: "Prime Showcase", description: "Members showing off their custom themes.", at: "Sat · 7:30 PM" },
];

export const polls: Poll[] = [
  {
    id: "p_school",
    question: "Are you coming to school tomorrow?",
    options: [
      { label: "Yes", votes: 142 },
      { label: "No", votes: 38 },
      { label: "Maybe", votes: 21 },
    ],
    closesIn: "5h",
  },
  {
    id: "p_launch",
    question: "Should we launch the beta tonight?",
    options: [
      { label: "Absolutely", votes: 78 },
      { label: "Wait for next week", votes: 22 },
    ],
    closesIn: "1d",
  },
];

export const games: Game[] = [
  { id: "g_velocity", title: "Velocity", tag: "Racing · 4P", players: 1247, gradient: "from-purple-500 via-fuchsia-500 to-pink-500" },
  { id: "g_flow", title: "Nexus Flow", tag: "Puzzle · 1P", players: 832, gradient: "from-cyan-500 via-blue-500 to-purple-500" },
  { id: "g_arena", title: "Pulse Arena", tag: "Action · 8P", players: 2104, gradient: "from-amber-500 via-orange-500 to-red-500" },
  { id: "g_chess", title: "Cipher Chess", tag: "Strategy · 2P", players: 318, gradient: "from-emerald-500 via-teal-500 to-cyan-500" },
];

export const rewards: Reward[] = [
  { id: "rw_color", title: "Custom Text Color", description: "Style your messages with any color in chat.", cost: 1500, tier: "common", icon: "🎨" },
  { id: "rw_sfx", title: "Chat Sound Pack", description: "Trigger soundbites in voice rooms.", cost: 2200, tier: "rare", icon: "🔊" },
  { id: "rw_badge", title: "Animated Badge", description: "Show off a glowing identifier on your profile.", cost: 3800, tier: "rare", icon: "✨" },
  { id: "rw_icon", title: "Custom App Icon", description: "Choose from 12 premium app icons.", cost: 4200, tier: "prime", icon: "📱" },
  { id: "rw_theme", title: "Theme Pack", description: "Unlock 6 hand-crafted dark themes.", cost: 5500, tier: "prime", icon: "🌌" },
  { id: "rw_prime", title: "Nexus Prime · 1 month", description: "2× NP, profile glow, all themes, priority rooms.", cost: 12000, tier: "prime", icon: "👑" },
];

export const initialNP = 2450;
