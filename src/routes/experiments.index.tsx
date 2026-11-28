import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { GitCompare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, fmtDate } from "@/components/app/page";
import { StatusBadge } from "@/components/app/status-badge";
import { SortHeader, compare, type SortState } from "@/components/app/sort";
import { useStore } from "@/lib/store";
import { RUN_STATUSES } from "@/lib/types";

type Search = { model?: string; dataset?: string };

export const Route = createFileRoute("/experiments/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["model"] === "string" ? { model: s["model"] } : {}),
    ...(typeof s["dataset"] === "string" ? { dataset: s["dataset"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Experiments — ModelBench" },
      { name: "description", content: "Search, filter and sort experiment runs and their evaluation metrics." },
      { property: "og:title", content: "Experiments — ModelBench" },
      { property: "og:description", content: "Search, filter and sort experiment runs and their evaluation metrics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExperimentsPage,
});

type Key = "name" | "status" | "createdAt" | "accuracy" | "precision" | "recall" | "f1" | "latencyMs";

function ExperimentsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [model, setModel] = useState(search.model ?? "all");
  const [dataset, setDataset] = useState(search.dataset ?? "all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<SortState<Key>>({ key: "createdAt", dir: "desc" });
  const [selected, setSelected] = useState<string[]>([]);

  const modelName = (id: string) => state.models.find((m) => m.id === id)?.name ?? "Unknown model";
  const datasetName = (id: string) => state.datasets.find((d) => d.id === id)?.name ?? "Unknown dataset";

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.experiments
      .filter((e) => (!s || `${e.name} ${e.author} ${modelName(e.modelId)} ${datasetName(e.datasetId)}`.toLowerCase().includes(s))
        && (model === "all" || e.modelId === model) && (dataset === "all" || e.datasetId === dataset) && (status === "all" || e.status === status))
      .sort((a, b) => sort.key === "name" || sort.key === "status" || sort.key === "createdAt"
        ? compare(a[sort.key], b[sort.key], sort.dir)
        : compare(a.metrics[sort.key], b.metrics[sort.key], sort.dir));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, q, model, dataset, status, sort]);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const filtersActive = q || model !== "all" || dataset !== "all" || status !== "all";
  const sh = (label: string, k: Key, right = false) => <SortHeader label={label} k={k} sort={sort} onSort={setSort} align={right ? "right" : "left"} />;

  return (
    <>
      <PageHeader title="Experiments" description={`${state.experiments.length} runs · metrics are seeded or manually entered demo records.`}
        actions={<>
          <Button size="sm" variant="outline" disabled={selected.length < 2}
            onClick={() => navigate({ to: "/compare", search: { ids: selected.join(",") } })}>
            <GitCompare className="size-3.5" />Compare{selected.length ? ` (${selected.length})` : ""}
          </Button>
          <Button size="sm" asChild><Link to="/experiments/new"><Plus className="size-3.5" />New experiment</Link></Button>
        </>} />
      <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_180px_200px_150px_auto]">
        <Input placeholder="Search runs, authors, models…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search experiments" className="h-9" />
        <Select value={model} onValueChange={setModel}>
          <SelectTrigger className="h-9" aria-label="Filter by model"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All models</SelectItem>{state.models.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={dataset} onValueChange={setDataset}>
          <SelectTrigger className="h-9" aria-label="Filter by dataset"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All datasets</SelectItem>{state.datasets.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9" aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All statuses</SelectItem>{RUN_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant="ghost" size="sm" className="h-9" disabled={!filtersActive}
          onClick={() => { setQ(""); setModel("all"); setDataset("all"); setStatus("all"); }}>Clear</Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState title={state.experiments.length ? "No runs match these filters" : "No experiments yet"}
          description="Record a manual evaluation to see it here."
          action={<Button size="sm" asChild><Link to="/experiments/new">New experiment</Link></Button>} />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table className="text-sm">
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"><span className="sr-only">Select for comparison</span></TableHead>
                <TableHead>{sh("Experiment", "name")}</TableHead>
                <TableHead>{sh("Status", "status")}</TableHead>
                <TableHead>{sh("Date", "createdAt")}</TableHead>
                <TableHead className="text-right">{sh("Acc", "accuracy", true)}</TableHead>
                <TableHead className="text-right">{sh("Prec", "precision", true)}</TableHead>
                <TableHead className="text-right">{sh("Recall", "recall", true)}</TableHead>
                <TableHead className="text-right">{sh("F1", "f1", true)}</TableHead>
                <TableHead className="text-right">{sh("Latency", "latencyMs", true)}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((e) => (
                <TableRow key={e.id} data-state={selected.includes(e.id) ? "selected" : undefined}>
                  <TableCell><Checkbox checked={selected.includes(e.id)} onCheckedChange={() => toggle(e.id)} aria-label={`Select ${e.name} for comparison`} /></TableCell>
                  <TableCell className="min-w-56">
                    <Link to="/experiments/$id" params={{ id: e.id }} className="font-medium hover:text-primary hover:underline">{e.name}</Link>
                    <div className="text-xs text-muted-foreground">{modelName(e.modelId)} · {datasetName(e.datasetId)}</div>
                  </TableCell>
                  <TableCell><StatusBadge status={e.status} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(e.createdAt)}</TableCell>
                  <TableCell className="text-right font-mono tabular">{e.metrics.accuracy.toFixed(3)}</TableCell>
                  <TableCell className="text-right font-mono tabular">{e.metrics.precision.toFixed(3)}</TableCell>
                  <TableCell className="text-right font-mono tabular">{e.metrics.recall.toFixed(3)}</TableCell>
                  <TableCell className="text-right font-mono font-semibold tabular">{e.metrics.f1.toFixed(3)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right font-mono tabular text-muted-foreground">{e.metrics.latencyMs.toFixed(1)} ms</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Tick two or more runs to compare them.</p>
    </>
  );
}