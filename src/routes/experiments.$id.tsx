import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, GitCompare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, Panel, fmtDate, fmtNum } from "@/components/app/page";
import { DemoBadge, SourceBadge, StatusBadge } from "@/components/app/status-badge";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { actions, useStore } from "@/lib/store";
import { METRICS, deriveConfusion, formatMetric } from "@/lib/metrics";
import { RUN_STATUSES, type RunStatus } from "@/lib/types";

export const Route = createFileRoute("/experiments/$id")({
  head: () => ({
    meta: [
      { title: "Experiment run — ModelBench" },
      { name: "description", content: "Metrics, confusion matrix, parameters and notes for an experiment run." },
      { property: "og:title", content: "Experiment run — ModelBench" },
      { property: "og:description", content: "Metrics, confusion matrix, parameters and notes for an experiment run." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExperimentDetail,
});

const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--popover-foreground)" };

function ExperimentDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { state } = useStore();
  const exp = state.experiments.find((e) => e.id === id);
  const [notes, setNotes] = useState(exp?.notes ?? "");
  useEffect(() => { setNotes(exp?.notes ?? ""); }, [exp?.notes]);

  if (!exp) {
    return <EmptyState title="Experiment not found" description="It may have been deleted or the demo data was reset."
      action={<Button size="sm" asChild><Link to="/experiments">Back to experiments</Link></Button>} />;
  }
  const model = state.models.find((m) => m.id === exp.modelId);
  const dataset = state.datasets.find((d) => d.id === exp.datasetId);
  const testSize = dataset ? Math.round((dataset.rows * dataset.split.test) / 100) : 1000;
  const cm = deriveConfusion(exp.metrics, testSize);
  const siblings = state.experiments.filter((e) => e.datasetId === exp.datasetId && e.status === "completed");
  const avg = (k: "accuracy" | "precision" | "recall" | "f1") => siblings.length ? siblings.reduce((s, e) => s + e.metrics[k], 0) / siblings.length : 0;
  const chart = (["accuracy", "precision", "recall", "f1"] as const).map((k) => ({ metric: k === "f1" ? "F1" : k[0]!.toUpperCase() + k.slice(1), run: exp.metrics[k], avg: avg(k) }));
  const minVal = Math.max(0, Math.floor(Math.min(...chart.flatMap((c) => [c.run, c.avg])) * 20) / 20 - 0.05);
  const peers = state.experiments.filter((e) => e.datasetId === exp.datasetId && e.id !== exp.id).slice(0, 2);

  const cells = [
    { label: "True positive", v: cm.tp, good: true }, { label: "False negative", v: cm.fn, good: false },
    { label: "False positive", v: cm.fp, good: false }, { label: "True negative", v: cm.tn, good: true },
  ];
  const max = Math.max(...cells.map((c) => c.v), 1);

  return (
    <>
      <Link to="/experiments" className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3" />Experiments</Link>
      <div className="mb-5 grid gap-3 lg:flex lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate font-mono text-lg font-semibold">{exp.name}</h1>
            <StatusBadge status={exp.status} /><SourceBadge source={exp.source} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {model ? `${model.name} v${model.version}` : "Unknown model"} on {dataset ? `${dataset.name} v${dataset.version}` : "unknown dataset"} · {fmtDate(exp.createdAt)} · {exp.author}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={exp.status} onValueChange={(v) => { actions.saveExperiment({ ...exp, status: v as RunStatus }); toast.success(`Status set to ${v}`); }}>
            <SelectTrigger className="h-8 w-36" aria-label="Change status"><SelectValue /></SelectTrigger>
            <SelectContent>{RUN_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
          </Select>
          {peers.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => navigate({ to: "/compare", search: { ids: [exp.id, ...peers.map((p) => p.id)].join(",") } })}>
              <GitCompare className="size-3.5" />Compare with peers
            </Button>
          )}
          <ConfirmDelete title={`Delete ${exp.name}?`} description="This permanently removes the run record from this browser."
            onConfirm={() => { actions.deleteExperiment(exp.id); toast.success("Experiment deleted"); navigate({ to: "/experiments" }); }}
            trigger={<Button size="sm" variant="outline" className="text-destructive"><Trash2 className="size-3.5" />Delete</Button>} />
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {METRICS.map((m) => (
          <div key={m.key} className="rounded-lg border bg-card p-3">
            <p className="text-xs text-muted-foreground">{m.label}</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular">{formatMetric(m.key, exp.metrics[m.key])}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Metrics vs. dataset average" action={<span className="text-xs text-muted-foreground">{siblings.length} completed runs on this dataset</span>}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -16, right: 8 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="metric" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[minVal, 1]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => v.toFixed(2)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => v.toFixed(4)} cursor={{ fill: "var(--muted)" }} />
                <Bar isAnimationActive={false} dataKey="run" name="This run" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="avg" name="Dataset avg" fill="var(--chart-2)" radius={[3, 3, 0, 0]} fillOpacity={0.6} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title={<span className="flex items-center gap-2">Confusion matrix <DemoBadge /></span>}>
          <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-center text-xs">
            <div />
            <div className="pb-1 text-muted-foreground">Pred. positive</div>
            <div className="pb-1 text-muted-foreground">Pred. negative</div>
            {[0, 2].map((row) => (
              <div key={row} className="contents">
                <div className="flex items-center pr-2 text-right text-muted-foreground">{row === 0 ? "Actual pos." : "Actual neg."}</div>
                {[cells[row]!, cells[row + 1]!].map((c) => (
                  <div key={c.label} className="rounded-md border p-3"
                    style={{ background: `color-mix(in oklab, var(${c.good ? "--chart-1" : "--chart-5"}) ${Math.round(8 + (Math.sqrt(c.v / max)) * 45)}%, transparent)` }}>
                    <div className="font-mono text-lg font-semibold tabular">{fmtNum(c.v)}</div>
                    <div className="text-[11px] text-muted-foreground">{c.label}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Illustrative values reconstructed from the recorded accuracy, precision and recall for a test split of {fmtNum(testSize)} rows. Not output from a real evaluation.
          </p>
        </Panel>

        <Panel title="Parameters">
          {Object.keys(exp.params).length === 0 ? <p className="text-sm text-muted-foreground">No parameters recorded.</p> : (
            <dl className="divide-y font-mono text-xs">
              {Object.entries(exp.params).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-1.5"><dt className="truncate text-muted-foreground">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          )}
        </Panel>

        <Panel title="Run metadata">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {[
              ["Run ID", exp.id], ["Record type", exp.source === "seed" ? "Seeded demo" : "Manual entry"],
              ["Model", model ? `${model.name} (${model.framework})` : "—"], ["Dataset", dataset ? `${dataset.name} v${dataset.version}` : "—"],
              ["Author", exp.author], ["Duration", exp.durationMin ? `${exp.durationMin} min` : "—"],
              ["Created", fmtDate(exp.createdAt)], ["Test rows", fmtNum(testSize)],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="truncate font-mono text-xs">{v}</dd></div>
            ))}
          </dl>
        </Panel>

        <Panel title="Notes" className="lg:col-span-2">
          <label htmlFor="exp-notes" className="sr-only">Notes</label>
          <Textarea id="exp-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
          <div className="mt-2 flex justify-end gap-2">
            <Button size="sm" variant="ghost" disabled={notes === exp.notes} onClick={() => setNotes(exp.notes)}>Discard</Button>
            <Button size="sm" disabled={notes === exp.notes} onClick={() => { actions.saveExperiment({ ...exp, notes }); toast.success("Notes saved"); }}>Save notes</Button>
          </div>
        </Panel>
      </div>
    </>
  );
}