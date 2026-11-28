import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { Trophy, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState, PageHeader, Panel } from "@/components/app/page";
import { StatusBadge } from "@/components/app/status-badge";
import { useStore } from "@/lib/store";
import { METRICS, formatMetric, winners } from "@/lib/metrics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/compare")({
  validateSearch: (s: Record<string, unknown>): { ids?: string } => (typeof s["ids"] === "string" ? { ids: s["ids"] } : {}),
  head: () => ({
    meta: [
      { title: "Compare runs — ModelBench" },
      { name: "description", content: "Compare experiment runs side by side with winner indicators." },
      { property: "og:title", content: "Compare runs — ModelBench" },
      { property: "og:description", content: "Compare experiment runs side by side with winner indicators." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ComparePage,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const MAX = 5;
const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--popover-foreground)" };

function ComparePage() {
  const { ids } = Route.useSearch();
  const navigate = useNavigate({ from: "/compare" });
  const { state } = useStore();
  const selectedIds = (ids ?? "").split(",").filter((id) => state.experiments.some((e) => e.id === id)).slice(0, MAX);
  const runs = selectedIds.map((id) => state.experiments.find((e) => e.id === id)!);
  const win = useMemo(() => winners(runs), [runs]);
  const modelName = (id: string) => state.models.find((m) => m.id === id)?.name ?? "Unknown";

  const setIds = (next: string[]) => navigate({ search: next.length ? { ids: next.join(",") } : {}, replace: true });
  const toggle = (id: string) => setIds(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);

  const chartData = METRICS.filter((m) => !m.lowerIsBetter).map((m) => {
    const row: Record<string, string | number> = { metric: m.label };
    runs.forEach((r) => { row[r.id] = r.metrics[m.key]; });
    return row;
  });
  const minVal = runs.length ? Math.max(0, Math.floor(Math.min(...runs.flatMap((r) => [r.metrics.accuracy, r.metrics.precision, r.metrics.recall, r.metrics.f1])) * 20) / 20 - 0.05) : 0;
  const overall = runs.length >= 2 ? runs.map((r) => ({ r, wins: METRICS.filter((m) => win[m.key].includes(r.id)).length })).sort((a, b) => b.wins - a.wins || b.r.metrics.f1 - a.r.metrics.f1)[0] : undefined;
  const mixedDatasets = new Set(runs.map((r) => r.datasetId)).size > 1;

  return (
    <>
      <PageHeader title="Compare runs" description={`Select 2–${MAX} runs. Selection is kept in the URL so you can share it.`}
        actions={selectedIds.length > 0 && <Button size="sm" variant="ghost" onClick={() => setIds([])}>Clear selection</Button>} />
      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
        <Panel title={`Runs (${selectedIds.length}/${MAX})`} className="xl:sticky xl:top-16 xl:self-start">
          <ul className="max-h-96 space-y-1 overflow-y-auto xl:max-h-[calc(100vh-12rem)]">
            {state.experiments.map((e) => {
              const checked = selectedIds.includes(e.id);
              const disabled = !checked && selectedIds.length >= MAX;
              return (
                <li key={e.id}>
                  <label className={cn("flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 hover:bg-muted", checked && "bg-accent", disabled && "cursor-not-allowed opacity-50")}>
                    <Checkbox checked={checked} disabled={disabled} onCheckedChange={() => toggle(e.id)} className="mt-0.5" />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-xs">{e.name}</span>
                      <span className="block text-[11px] text-muted-foreground">{modelName(e.modelId)} · F1 {e.metrics.f1.toFixed(3)}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Panel>
        <div className="min-w-0 space-y-4">
          {runs.length < 2 ? (
            <EmptyState title="Pick at least two runs" description="Tick runs on the left to compare their metrics side by side." />
          ) : (
            <>
              {overall && (
                <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/10 p-3">
                  <Trophy className="size-5 shrink-0 text-primary" />
                  <p className="text-sm"><span className="font-mono font-semibold">{overall.r.name}</span> leads on {overall.wins} of {METRICS.length} metrics.</p>
                </div>
              )}
              {mixedDatasets && <p className="rounded-md border border-warning/30 bg-warning/5 p-2.5 text-xs text-warning">These runs use different datasets, so metrics are not directly comparable.</p>}
              <Panel title="Metric table">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3 font-medium">Metric</th>
                        {runs.map((r, i) => (
                          <th key={r.id} className="min-w-36 py-2 pr-3 font-medium">
                            <div className="flex items-center gap-1.5">
                              <span className="size-2 shrink-0 rounded-full" style={{ background: COLORS[i] }} />
                              <Link to="/experiments/$id" params={{ id: r.id }} className="truncate font-mono text-foreground hover:underline">{r.name}</Link>
                              <button type="button" onClick={() => toggle(r.id)} aria-label={`Remove ${r.name}`} className="ml-auto rounded p-0.5 hover:bg-muted"><X className="size-3" /></button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="py-2 pr-3 text-xs text-muted-foreground">Status</td>
                        {runs.map((r) => <td key={r.id} className="py-2 pr-3"><StatusBadge status={r.status} /></td>)}
                      </tr>
                      {METRICS.map((m) => (
                        <tr key={m.key} className="border-b last:border-0">
                          <td className="py-2 pr-3 text-xs text-muted-foreground">{m.label}{m.lowerIsBetter && <span className="ml-1">(lower is better)</span>}</td>
                          {runs.map((r) => {
                            const isWin = win[m.key].includes(r.id);
                            return (
                              <td key={r.id} className={cn("py-2 pr-3 font-mono tabular", isWin && "font-semibold text-success")}>
                                {formatMetric(m.key, r.metrics[m.key])}
                                {isWin && <Trophy className="ml-1 inline size-3" aria-label="Best" />}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
              <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Panel title="Quality metrics">
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ left: -16, right: 8 }}>
                        <CartesianGrid stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="metric" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[minVal, 1]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => v.toFixed(2)} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => v.toFixed(4)} cursor={{ fill: "var(--muted)" }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        {runs.map((r, i) => <Bar isAnimationActive={false} key={r.id} dataKey={r.id} name={r.name} fill={COLORS[i]} radius={[3, 3, 0, 0]} />)}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
                <Panel title="Inference latency">
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={runs.map((r, i) => ({ name: r.name, latency: r.metrics.latencyMs, fill: COLORS[i] }))} layout="vertical" margin={{ left: 0, right: 16 }}>
                        <CartesianGrid stroke="var(--border)" horizontal={false} />
                        <XAxis type="number" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} unit=" ms" />
                        <YAxis type="category" dataKey="name" hide />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v.toFixed(1)} ms`} cursor={{ fill: "var(--muted)" }} />
                        <Bar isAnimationActive={false} dataKey="latency" name="Latency" radius={[0, 3, 3, 0]}>
                          {runs.map((r, i) => <Cell key={r.id} fill={COLORS[i]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}