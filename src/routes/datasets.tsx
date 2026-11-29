import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader, fmtDate, fmtNum } from "@/components/app/page";
import { DatasetDialog } from "@/components/app/dataset-dialog";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { actions, useStore } from "@/lib/store";
import { TASKS } from "@/lib/types";
import { HuggingFaceHub } from "@/components/app/huggingface-hub";

export const Route = createFileRoute("/datasets")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" ? { q: s["q"] } : {}),
  head: () => ({
    meta: [
      { title: "Datasets — ModelBench" },
      { name: "description", content: "Dataset registry with versions, sizes, tasks and split information." },
      { property: "og:title", content: "Datasets — ModelBench" },
      { property: "og:description", content: "Dataset registry with versions, sizes, tasks and split information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DatasetsPage,
});

function DatasetsPage() {
  const { q: initialQ } = Route.useSearch();
  const { state } = useStore();
  const [q, setQ] = useState(initialQ ?? "");
  const [task, setTask] = useState("all");
  const [sort, setSort] = useState<"createdAt" | "rows" | "name">("createdAt");

  const runCount = useMemo(() => {
    const c: Record<string, number> = {};
    for (const e of state.experiments) c[e.datasetId] = (c[e.datasetId] ?? 0) + 1;
    return c;
  }, [state.experiments]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.datasets
      .filter((d) => (!s || `${d.name} ${d.notes}`.toLowerCase().includes(s)) && (task === "all" || d.task === task))
      .sort((a, b) => sort === "rows" ? b.rows - a.rows : sort === "name" ? a.name.localeCompare(b.name) : b.createdAt.localeCompare(a.createdAt));
  }, [state.datasets, q, task, sort]);

  const remove = (id: string, name: string) => {
    if ((runCount[id] ?? 0) > 0) {
      toast.error("Dataset has linked runs", { description: "Delete its experiments first." });
      return;
    }
    actions.deleteDataset(id);
    toast.success("Dataset deleted", { description: name });
  };

  return (
    <>
      <PageHeader title="Datasets" description="Discover public Hugging Face datasets and manage your local dataset registry."
        actions={<DatasetDialog trigger={<Button size="sm"><Plus className="size-3.5" />Register dataset</Button>} />} />
      <HuggingFaceHub kind="datasets" />
      <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px_160px]">
        <Input placeholder="Search datasets…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search datasets" className="h-9" />
        <Select value={task} onValueChange={setTask}>
          <SelectTrigger className="h-9" aria-label="Filter by task"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All tasks</SelectItem>{TASKS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="h-9" aria-label="Sort datasets"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt">Newest first</SelectItem>
            <SelectItem value="rows">Most rows</SelectItem>
            <SelectItem value="name">Name A–Z</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No datasets match" description="Try a different search or register a dataset." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((d) => (
            <article key={d.id} className="flex flex-col rounded-lg border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <h2 className="truncate font-medium">{d.name}</h2>
                  <p className="text-xs text-muted-foreground">{d.task}</p>
                </div>
                <span className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px]">v{d.version}</span>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div><dt className="text-muted-foreground">Rows</dt><dd className="font-mono tabular">{fmtNum(d.rows)}</dd></div>
                <div><dt className="text-muted-foreground">Features</dt><dd className="font-mono tabular">{d.features}</dd></div>
                <div><dt className="text-muted-foreground">Runs</dt><dd><Link to="/experiments" search={{ dataset: d.id }} className="font-mono text-primary hover:underline">{runCount[d.id] ?? 0}</Link></dd></div>
              </dl>
              <div className="mt-3">
                <div className="flex h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Split: ${d.split.train}% train, ${d.split.val}% validation, ${d.split.test}% test`}>
                  <div className="bg-chart-1" style={{ width: `${d.split.train}%` }} />
                  <div className="bg-chart-2" style={{ width: `${d.split.val}%` }} />
                  <div className="bg-chart-4" style={{ width: `${d.split.test}%` }} />
                </div>
                <div className="mt-1.5 flex gap-3 font-mono text-[11px] text-muted-foreground">
                  <span><span className="mr-1 inline-block size-2 rounded-sm bg-chart-1" />train {d.split.train}%</span>
                  <span><span className="mr-1 inline-block size-2 rounded-sm bg-chart-2" />val {d.split.val}%</span>
                  <span><span className="mr-1 inline-block size-2 rounded-sm bg-chart-4" />test {d.split.test}%</span>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-foreground">{d.notes || "No notes."}</p>
              <div className="mt-3 flex items-center justify-between border-t pt-3">
                <span className="text-xs text-muted-foreground">Added {fmtDate(d.createdAt)}</span>
                <div className="flex gap-1">
                  <DatasetDialog dataset={d} trigger={<Button variant="ghost" size="icon" className="size-7" aria-label={`Edit ${d.name}`}><Pencil className="size-3.5" /></Button>} />
                  <ConfirmDelete title={`Delete ${d.name}?`} description="This removes the dataset from the registry. Datasets with linked runs cannot be deleted."
                    onConfirm={() => remove(d.id, d.name)}
                    trigger={<Button variant="ghost" size="icon" className="size-7 text-muted-foreground hover:text-destructive" aria-label={`Delete ${d.name}`}><Trash2 className="size-3.5" /></Button>} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}