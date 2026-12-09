import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function GlassCard({
  children,
  className,
  strong,
  glow,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  strong?: boolean;
  glow?: "primary" | "rival" | null;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        strong ? "glass-strong" : "glass",
        "rounded-3xl",
        glow === "primary" && "glow-primary",
        glow === "rival" && "glow-rival",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between px-1">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function StatTile({
  label,
  value,
  unit,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: string;
  tone?: "default" | "primary" | "rival" | "accent";
}) {
  const toneClass =
    tone === "primary"
      ? "text-primary"
      : tone === "rival"
        ? "text-rival"
        : tone === "accent"
          ? "text-accent"
          : "text-foreground";
  return (
    <GlassCard className="p-4">
      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className={cn("numeric mt-2 text-4xl font-bold", toneClass)}>
        {value}
        {unit ? <span className="ml-1 text-base font-semibold opacity-60">{unit}</span> : null}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </GlassCard>
  );
}

export function Chip({
  active,
  children,
  onClick,
  tone = "default",
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  tone?: "default" | "rival";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
        active
          ? tone === "rival"
            ? "border-rival/50 bg-rival/20 text-rival"
            : "border-primary/50 bg-primary/20 text-primary"
          : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <GlassCard className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      {icon ? <div className="mb-1 text-primary">{icon}</div> : null}
      <p className="font-display text-base font-semibold">{title}</p>
      {description ? (
        <p className="max-w-xs text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </GlassCard>
  );
}
