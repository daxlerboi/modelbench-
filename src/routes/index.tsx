import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowRight, Boxes, Database, FlaskConical, Trophy } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, fmtDate } from "@/components/app/page";
import { StatusBadge } from "@/components/app/status-badge";
import { useStore } from "@/lib/store";
import { bestF1 } from "@/lib/metrics";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — ModelBench" },
      { name: "description", content: "Experiment activity, metric trends and model leaderboard for your ML workspace." },
      { property: "og:title", content: "Overview — ModelBench" },
      { property: "og:description", content: "Experiment activity, metric trends and model leaderboard for your ML workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--popover-foreground)" };

function Kpi({ label, value, sub, icon: Icon }: { label: string; value: string; sub: string; icon: typeof Boxes }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between text-muted-foreground">
        <p className="text-xs font-medium">{label}</p><Icon className="size-4" />
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold tabular">{value}</p>
      <p className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function Overview() {
  const { state } = useStore();
  const { experiments, models, datasets } = state;
  const best = bestF1(experiments);
  const completed = experiments.filter((e) => e.status === "completed").length;
  const modelName = (id: string) => models.find((m) => m.id === id)?.name ?? "Unknown";

  const realExperiments = experiments.filter((e) => e.source !== "seed");
  const realModels = models.filter((m) => !m.id.startsWith("mdl-"));
  const trend = useMemo(() => realExperiments
    .filter((e) => e.status === "completed" || e.status === "running")
    .slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((e) => ({ date: fmtDate(e.createdAt).replace(/, \d{4}$/, ""), name: e.name, f1: e.metrics.f1, accuracy: e.metrics.accuracy })), [experiments]);

  const leaderboard = useMemo(() => realModels.map((m) => {
    const runs = realExperiments.filter((e) => e.modelId === m.id && e.status === "completed");
    const top = runs.reduce<typeof runs[number] | undefined>((b, r) => (!b || r.metrics.f1 > b.metrics.f1 ? r : b), undefined);
    return { m, runs: runs.length, top };
  }).filter((x) => x.top).sort((a, b) => b.top!.metrics.f1 - a.top!.metrics.f1), [realModels, realExperiments]);

  const recent = realExperiments.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  return (
    <>
      <div className="mb-5 grid gap-3 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><h1 className="text-xl font-semibold tracking-tight">Overview</h1></div>
          <p className="mt-1 text-sm text-muted-foreground">{state.settings.workspace} · metrics are calculated from your recorded experiments.</p>
        </div>
        <Button size="sm" variant="outline" asChild><Link to="/compare">Compare runs</Link></Button>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Experiments" value={String(realExperiments.length)} sub={`${completed} completed`} icon={FlaskConical} />
        <Kpi label="Registered models" value={String(realModels.length)} sub={`${realModels.filter((m) => m.status === "production").length} in production`} icon={Boxes} />
        <Kpi label="Datasets" value={String(datasets.filter((d) => !d.id.startsWith("ds-")).length)} sub="Registered datasets" icon={Database} />
        <Kpi label="Best F1" value={best ? best.metrics.f1.toFixed(3) : "—"} sub={best ? best.name : "No completed runs"} icon={Trophy} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Metric trend" action={<span className="text-xs text-muted-foreground">Completed & running runs by date</span>} className="lg:col-span-2">
          {trend.length < 2 ? <EmptyState title="Not enough runs to chart" /> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ left: -16, right: 8, top: 4 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0.4, 1]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => v.toFixed(1)} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => v.toFixed(4)}
                    labelFormatter={(_, p) => (p[0]?.payload as { name?: string } | undefined)?.name ?? ""} />
                  <Line isAnimationActive={false} type="monotone" dataKey="f1" name="F1" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} />
                  <Line isAnimationActive={false} type="monotone" dataKey="accuracy" name="Accuracy" stroke="var(--chart-2)" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="4 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Model leaderboard" action={<span className="text-xs text-muted-foreground">Best F1</span>}>
          {leaderboard.length === 0 ? <p className="text-sm text-muted-foreground">No real benchmark results yet. Run an experiment to populate this leaderboard.</p> : (
            <ol className="space-y-2">
              {leaderboard.map(({ m, runs, top }, i) => (
                <li key={m.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{m.name}</p>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${top!.metrics.f1 * 100}%` }} /></div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{runs} {runs === 1 ? "run" : "runs"} · {m.framework}</p>
                  </div>
                  <Link to="/experiments/$id" params={{ id: top!.id }} className="font-mono text-sm font-semibold tabular hover:text-primary">{top!.metrics.f1.toFixed(3)}</Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel title="Recent activity" action={<Link to="/experiments" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">All experiments <ArrowRight className="size-3" /></Link>} className="lg:col-span-3">
          {recent.length === 0 ? (
            <EmptyState title="No real experiment activity yet" description="Your imported models are registered, but benchmark results appear here only after you run an experiment." action={<Button size="sm" asChild><Link to="/experiments/new">New experiment</Link></Button>} />
          ) : (
            <ul className="divide-y">
              {recent.map((e) => (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 sm:grid-cols-[minmax(0,1fr)_7rem_6rem_6rem]">
                  <div className="min-w-0">
                    <Link to="/experiments/$id" params={{ id: e.id }} className="truncate font-mono text-sm hover:text-primary hover:underline">{e.name}</Link>
                    <p className="truncate text-xs text-muted-foreground">{modelName(e.modelId)} · {e.author}</p>
                  </div>
                  <StatusBadge status={e.status} className="justify-self-end sm:justify-self-start" />
                  <span className="hidden font-mono text-sm tabular sm:block">F1 {e.metrics.f1.toFixed(3)}</span>
                  <span className="hidden text-right text-xs text-muted-foreground sm:block">{fmtDate(e.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}