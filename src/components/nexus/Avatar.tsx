import { cn } from "@/lib/utils";

export type AvatarUser = {
  id?: string;
  display_name?: string | null;
  username?: string | null;
  avatar_url?: string | null;
  is_prime?: boolean | null;
  custom_color?: string | null;
};

const SIZES = {
  sm: "size-7 text-[10px]",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
  xl: "size-16 text-xl",
};

function colorFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return `hsl(${hue} 80% 60%)`;
}

export function NexusAvatar({
  user,
  size = "md",
}: {
  user: AvatarUser | null | undefined;
  size?: keyof typeof SIZES;
  showStatus?: boolean;
}) {
  const name = user?.display_name || user?.username || "?";
  const color = user?.custom_color || colorFor(user?.id || name);
  const initial = name[0]?.toUpperCase() ?? "?";
  return (
    <div className="relative shrink-0">
      {user?.avatar_url ? (
        <img src={user.avatar_url} alt={name} className={cn("rounded-full object-cover ring-1 ring-white/10", SIZES[size])} />
      ) : (
        <div
          className={cn("rounded-full font-semibold grid place-items-center text-white ring-1 ring-white/10", SIZES[size])}
          style={{
            background: `linear-gradient(135deg, ${color}, ${color}80)`,
            boxShadow: user?.is_prime ? `0 0 16px -2px ${color}80` : undefined,
          }}
        >
          {initial}
        </div>
      )}
    </div>
  );
}
