import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Info, Plus, X } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, PageHeader, Panel } from "@/components/app/page";
import { actions, newId, useStore } from "@/lib/store";
import { f1Score } from "@/lib/metrics";
import { RUN_STATUSES, type RunStatus } from "@/lib/types";

export const Route = createFileRoute("/experiments/new")({
  head: () => ({
    meta: [
      { title: "New experiment — ModelBench" },
      { name: "description", content: "Record a manual evaluation run for a model and dataset." },
      { property: "og:title", content: "New experiment — ModelBench" },
      { property: "og:description", content: "Record a manual evaluation run for a model and dataset." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewExperiment,
});

const ratio = (l: string) => z.coerce.number({ message: `${l} must be a number` }).min(0, `${l} must be between 0 and 1`).max(1, `${l} must be between 0 and 1`);
const schema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(80),
  modelId: z.string().min(1, "Choose a model"),
  datasetId: z.string().min(1, "Choose a dataset"),
  status: z.enum(["queued", "running", "completed", "failed"]),
  author: z.string().trim().min(1, "Enter who ran the evaluation").max(60),
  accuracy: ratio("Accuracy"), precision: ratio("Precision"), recall: ratio("Recall"),
  latencyMs: z.coerce.number({ message: "Latency must be a number" }).positive("Latency must be greater than 0").max(100000),
  durationMin: z.coerce.number({ message: "Duration must be a number" }).min(0).max(100000),
  notes: z.string().max(2000),
});
type Form = Record<keyof z.infer<typeof schema>, string>;
type Key = keyof Form;

function NewExperiment() {
  const { state } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form>({
    name: "", modelId: "", datasetId: "", status: "completed", author: state.settings.displayName,
    accuracy: "", precision: "", recall: "", latencyMs: "", durationMin: "0", notes: "",
  });
  const [params, setParams] = useState<{ k: string; v: string }[]>([{ k: "", v: "" }]);
  const [errors, setErrors] = useState<Partial<Record<Key | "params", string>>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: Key, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const p = Number(form.precision), r = Number(form.recall);
  const f1Preview = form.precision && form.recall && p >= 0 && p <= 1 && r >= 0 && r <= 1 ? f1Score(p, r).toFixed(4) : "—";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = schema.safeParse(form);
    const errs: Partial<Record<Key | "params", string>> = {};
    if (!res.success) for (const i of res.error.issues) { const k = i.path[0] as Key; errs[k] ??= i.message; }
    const filled = params.filter((x) => x.k.trim() || x.v.trim());
    if (filled.some((x) => !x.k.trim() || !x.v.trim())) errs.params = "Each parameter needs both a name and a value";
    const keys = filled.map((x) => x.k.trim());
    if (new Set(keys).size !== keys.length) errs.params = "Parameter names must be unique";
    setErrors(errs);
    if (!res.success || Object.keys(errs).length) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    const d = res.data;
    setSaving(true);
    const id = newId("exp");
    actions.saveExperiment({
      id, name: d.name, modelId: d.modelId, datasetId: d.datasetId, status: d.status, author: d.author,
      createdAt: new Date().toISOString(), durationMin: d.durationMin, notes: d.notes, source: "manual",
      params: Object.fromEntries(filled.map((x) => [x.k.trim(), x.v.trim()])),
      metrics: { accuracy: d.accuracy, precision: d.precision, recall: d.recall, f1: f1Score(d.precision, d.recall), latencyMs: d.latencyMs },
    });
    toast.success("Evaluation record saved", { description: d.name });
    navigate({ to: "/experiments/$id", params: { id } });
  };

  const err = (k: Key) => errors[k];
  const metricInput = (k: Key, label: string, hint: string) => (
    <Field label={label} htmlFor={`n-${k}`} error={err(k)} hint={hint}>
      <Input id={`n-${k}`} inputMode="decimal" value={form[k]} onChange={(e) => set(k, e.target.value)} className="font-mono" aria-invalid={!!err(k)} />
    </Field>
  );

  if (state.models.length === 0 || state.datasets.length === 0) {
    return (
      <>
        <PageHeader title="New experiment" />
        <Panel><p className="text-sm text-muted-foreground">Register at least one model and one dataset first.</p>
          <div className="mt-3 flex gap-2"><Button size="sm" asChild><Link to="/models">Models</Link></Button><Button size="sm" variant="outline" asChild><Link to="/datasets">Datasets</Link></Button></div>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader title="New experiment" description="Record the results of an evaluation you ran elsewhere." />
      <div className="mb-4 flex gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-warning" />
        <p><span className="font-medium">Manual evaluation record.</span> <span className="text-muted-foreground">ModelBench has no training or evaluation backend yet — nothing is executed. The metrics you enter are stored as-is in this browser.</span></p>
      </div>
      <form onSubmit={submit} noValidate className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Run">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Experiment name" htmlFor="n-name" error={err("name")}>
                  <Input id="n-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="fraud-xgb-depth10" aria-invalid={!!err("name")} />
                </Field>
              </div>
              <Field label="Model" htmlFor="n-model" error={err("modelId")}>
                <Select value={form.modelId} onValueChange={(v) => set("modelId", v)}>
                  <SelectTrigger id="n-model" aria-invalid={!!err("modelId")}><SelectValue placeholder="Select model" /></SelectTrigger>
                  <SelectContent>{state.models.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} v{m.version}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Dataset" htmlFor="n-dataset" error={err("datasetId")}>
                <Select value={form.datasetId} onValueChange={(v) => set("datasetId", v)}>
                  <SelectTrigger id="n-dataset" aria-invalid={!!err("datasetId")}><SelectValue placeholder="Select dataset" /></SelectTrigger>
                  <SelectContent>{state.datasets.map((d) => <SelectItem key={d.id} value={d.id}>{d.name} v{d.version}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Status" htmlFor="n-status">
                <Select value={form.status} onValueChange={(v) => set("status", v as RunStatus)}>
                  <SelectTrigger id="n-status"><SelectValue /></SelectTrigger>
                  <SelectContent>{RUN_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Author" htmlFor="n-author" error={err("author")}>
                <Input id="n-author" value={form.author} onChange={(e) => set("author", e.target.value)} aria-invalid={!!err("author")} />
              </Field>
            </div>
          </Panel>
          <Panel title="Hyperparameters" action={<Button type="button" size="sm" variant="ghost" className="h-7" onClick={() => setParams((p) => [...p, { k: "", v: "" }])}><Plus className="size-3.5" />Add</Button>}>
            <div className="space-y-2">
              {params.map((row, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
                  <Input aria-label={`Parameter ${i + 1} name`} placeholder="e.g. learning_rate" value={row.k} className="font-mono text-xs"
                    onChange={(e) => setParams((p) => p.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} />
                  <Input aria-label={`Parameter ${i + 1} value`} placeholder="e.g. 0.001" value={row.v} className="font-mono text-xs"
                    onChange={(e) => setParams((p) => p.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove parameter ${i + 1}`} onClick={() => setParams((p) => p.filter((_, j) => j !== i))}><X className="size-4" /></Button>
                </div>
              ))}
              {params.length === 0 && <p className="text-sm text-muted-foreground">No parameters. Add one if relevant.</p>}
              {errors.params && <p className="text-xs text-destructive" role="alert">{errors.params}</p>}
            </div>
          </Panel>
          <Panel title="Notes">
            <label htmlFor="n-notes" className="sr-only">Notes</label>
            <Textarea id="n-notes" rows={4} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="What changed, observations, follow-ups…" />
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Metrics">
            <div className="space-y-3">
              {metricInput("accuracy", "Accuracy", "0 – 1")}
              {metricInput("precision", "Precision", "0 – 1")}
              {metricInput("recall", "Recall", "0 – 1")}
              <div className="rounded-md border bg-muted/40 p-2.5">
                <p className="text-xs text-muted-foreground">F1 (computed from precision & recall)</p>
                <p className="font-mono text-lg font-semibold">{f1Preview}</p>
              </div>
              {metricInput("latencyMs", "Inference latency (ms)", "Per-sample, p50")}
              {metricInput("durationMin", "Run duration (min)", "Optional")}
            </div>
          </Panel>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" asChild><Link to="/experiments">Cancel</Link></Button>
            <Button type="submit" className="flex-1" disabled={saving}>{saving ? "Saving…" : "Save record"}</Button>
          </div>
        </div>
      </form>
    </>
  );
}