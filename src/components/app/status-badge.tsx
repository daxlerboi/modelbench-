import { cn } from "@/lib/utils";
import type { ModelStatus, RunStatus } from "@/lib/types";

const styles: Record<ModelStatus | RunStatus, string> = {
  completed: "bg-success/15 text-success border-success/30",
  production: "bg-success/15 text-success border-success/30",
  running: "bg-info/15 text-info border-info/30",
  staging: "bg-info/15 text-info border-info/30",
  queued: "bg-muted text-muted-foreground border-border",
  development: "bg-primary/15 text-primary border-primary/30",
  failed: "bg-destructive/15 text-destructive border-destructive/30",
  archived: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({ status, className }: { status: ModelStatus | RunStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[11px] font-medium capitalize", styles[status], className)}>
      <span className={cn("size-1.5 rounded-full bg-current", status === "running" && "animate-pulse")} aria-hidden />
      {status}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded border border-warning/40 bg-warning/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-warning", className)}>
      DEMO DATA
    </span>
  );
}

export function SourceBadge({ source }: { source: "seed" | "manual" }) {
  return (
    <span className="inline-flex rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
      {source === "seed" ? "seeded demo" : "manual record"}
    </span>
  );
}