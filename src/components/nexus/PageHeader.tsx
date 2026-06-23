import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  actions,
  icon,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <header className="h-20 shrink-0 px-8 flex items-center justify-between border-b border-border bg-background/40 backdrop-blur-md">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="size-11 rounded-2xl grid place-items-center bg-primary/10 text-primary border border-primary/20">
            {icon}
          </div>
        )}
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight">{title}</h1>
          {subtitle && <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
