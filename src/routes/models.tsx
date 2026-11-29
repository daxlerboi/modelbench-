import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, fmtDate } from "@/components/app/page";
import { StatusBadge } from "@/components/app/status-badge";
import { ModelDialog } from "@/components/app/model-dialog";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { SortHeader, compare, type SortState } from "@/components/app/sort";
import { actions, useStore } from "@/lib/store";
import { FRAMEWORKS, MODEL_STATUSES } from "@/lib/types";
import { HuggingFaceHub } from "@/components/app/huggingface-hub";

export const Route = createFileRoute("/models")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" ? { q: s["q"] } : {}),
  head: () => ({
    meta: [
      { title: "Models — ModelBench" },
      { name: "description", content: "Model registry with frameworks, versions, status and linked runs." },
      { property: "og:title", content: "Models — ModelBench" },
      { property: "og:description", content: "Model registry with frameworks, versions, status and linked runs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ModelsPage,
});

type Key = "name" | "framework" | "version" | "status" | "runs" | "createdAt";

function ModelsPage() {
  const { q: initialQ } = Route.useSearch();
  const { state } = useStore();
  const [q, setQ] = useState(initialQ ?? "");
  const [fw, setFw] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<SortState<Key>>({ key: "createdAt", dir: "desc" });

  const runCount = useMemo(() => {
    const c: Record<string, number> = {};
    for (const e of state.experiments) c[e.modelId] = (c[e.modelId] ?? 0) + 1;
    return c;
  }, [state.experiments]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.models
      .filter((m) => (!s || `${m.name} ${m.task} ${m.description}`.toLowerCase().includes(s)) && (fw === "all" || m.framework === fw) && (status === "all" || m.status === status))
      .sort((a, b) => sort.key === "runs" ? compare(runCount[a.id] ?? 0, runCount[b.id] ?? 0, sort.dir) : compare(a[sort.key], b[sort.key], sort.dir));
  }, [state.models, q, fw, status, sort, runCount]);

  const remove = (id: string, name: string) => {
    if ((runCount[id] ?? 0) > 0) {
      toast.error("Model has linked runs", { description: "Delete or reassign its experiments first." });
      return;
    }
    actions.deleteModel(id);
    toast.success("Model deleted", { description: name });
  };

  return (
    <>
      <PageHeader title="Model Hub & Registry" description="Discover public Hugging Face models and manage your registered model versions."
        actions={<ModelDialog trigger={<Button size="sm"><Plus className="size-3.5" />Register model</Button>} />} />
      <HuggingFaceHub kind="models" />
      <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px_160px]">
        <Input placeholder="Search models…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search models" className="h-9" />
        <Select value={fw} onValueChange={setFw}>
          <SelectTrigger className="h-9" aria-label="Filter by framework"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All frameworks</SelectItem>{FRAMEWORKS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9" aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All statuses</SelectItem>{MODEL_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No models match" description="Try a different search or filter, or register a new model." />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead><SortHeader label="Model" k="name" sort={sort} onSort={setSort} /></TableHead>
                <TableHead className="hidden md:table-cell"><SortHeader label="Framework" k="framework" sort={sort} onSort={setSort} /></TableHead>
                <TableHead className="hidden lg:table-cell">Task</TableHead>
                <TableHead><SortHeader label="Version" k="version" sort={sort} onSort={setSort} /></TableHead>
                <TableHead><SortHeader label="Status" k="status" sort={sort} onSort={setSort} /></TableHead>
                <TableHead className="text-right"><SortHeader label="Runs" k="runs" sort={sort} onSort={setSort} align="right" /></TableHead>
                <TableHead className="hidden sm:table-cell"><SortHeader label="Created" k="createdAt" sort={sort} onSort={setSort} /></TableHead>
                <TableHead className="w-20"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="font-medium">{m.name}</div>
                    <div className="max-w-xs truncate text-xs text-muted-foreground">{m.description}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm">{m.framework}</TableCell>
                  <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{m.task}</TableCell>
                  <TableCell className="font-mono text-xs">v{m.version}</TableCell>
                  <TableCell><StatusBadge status={m.status} /></TableCell>
                  <TableCell className="text-right tabular">
                    <Link to="/experiments" search={{ model: m.id }} className="text-primary hover:underline">{runCount[m.id] ?? 0}</Link>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">{fmtDate(m.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <ModelDialog model={m} trigger={<Button variant="ghost" size="icon" className="size-7" aria-label={`Edit ${m.name}`}><Pencil className="size-3.5" /></Button>} />
                      <ConfirmDelete title={`Delete ${m.name}?`} description="This removes the model from the registry. Models with linked runs cannot be deleted."
                        onConfirm={() => remove(m.id, m.name)}
                        trigger={<Button variant="ghost" size="icon" className="size-7 text-muted-foreground hover:text-destructive" aria-label={`Delete ${m.name}`}><Trash2 className="size-3.5" /></Button>} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}