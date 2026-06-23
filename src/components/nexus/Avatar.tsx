import type { User } from "@/lib/nexus-data";
import { cn } from "@/lib/utils";

const statusColor: Record<User["status"], string> = {
  online: "bg-emerald-400",
  idle: "bg-amber-400",
  dnd: "bg-rose-500",
  offline: "bg-zinc-500",
};

export function NexusAvatar({
  user,
  size = "md",
  showStatus = true,
}: {
  user: User;
  size?: "sm" | "md" | "lg" | "xl";
  showStatus?: boolean;
}) {
  const sizes = {
    sm: "size-7 text-[10px]",
    md: "size-10 text-sm",
    lg: "size-12 text-base",
    xl: "size-16 text-xl",
  };
  const dot = {
    sm: "size-2",
    md: "size-2.5",
    lg: "size-3",
    xl: "size-4",
  };

  return (
    <div className="relative shrink-0">
      <div
        className={cn(
          "rounded-full font-semibold grid place-items-center text-white ring-1 ring-white/10",
          sizes[size],
        )}
        style={{
          background: `linear-gradient(135deg, ${user.color}, ${user.color}80)`,
          boxShadow: user.isPrime ? `0 0 16px -2px ${user.color}80` : undefined,
        }}
      >
        {user.displayName[0]}
      </div>
      {showStatus && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-background",
            dot[size],
            statusColor[user.status],
          )}
        />
      )}
    </div>
  );
}
