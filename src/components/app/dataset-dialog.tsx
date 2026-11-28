import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { actions, newId } from "@/lib/store";
import { TASKS, type Dataset } from "@/lib/types";
import { Field } from "./page";

const int = (label: string, min: number) => z.coerce.number({ message: `${label} must be a number` }).int(`${label} must be a whole number`).min(min, `${label} must be at least ${min}`);
const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  version: z.string().trim().regex(/^\d+(\.\d+){0,2}$/, "Use a version like 1.0 or 2.1.3"),
  rows: int("Rows", 1),
  features: int("Features", 1),
  task: z.string().min(1, "Choose a task"),
  train: int("Train %", 1).max(98),
  val: int("Validation %", 0).max(98),
  test: int("Test %", 1).max(98),
  notes: z.string().max(500, "Keep under 500 characters"),
}).refine((d) => d.train + d.val + d.test === 100, { message: "Split percentages must add up to 100", path: ["test"] });

type Form = Record<"name" | "version" | "rows" | "features" | "task" | "train" | "val" | "test" | "notes", string>;
type Key = keyof Form;
const empty: Form = { name: "", version: "1.0", rows: "", features: "", task: "", train: "80", val: "10", test: "10", notes: "" };

export function DatasetDialog({ dataset, trigger }: { dataset?: Dataset; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(dataset ? {
      name: dataset.name, version: dataset.version, rows: String(dataset.rows), features: String(dataset.features), task: dataset.task,
      train: String(dataset.split.train), val: String(dataset.split.val), test: String(dataset.split.test), notes: dataset.notes,
    } : empty);
  }, [open, dataset]);
  const set = (k: Key, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) {
      const errs: Partial<Record<Key, string>> = {};
      for (const i of r.error.issues) { const k = i.path[0] as Key; errs[k] ??= i.message; }
      setErrors(errs);
      return;
    }
    const d = r.data;
    actions.saveDataset({
      id: dataset?.id ?? newId("ds"), createdAt: dataset?.createdAt ?? new Date().toISOString(),
      name: d.name, version: d.version, rows: d.rows, features: d.features, task: d.task,
      split: { train: d.train, val: d.val, test: d.test }, notes: d.notes,
    });
    toast.success(dataset ? "Dataset updated" : "Dataset registered", { description: `${d.name} v${d.version}` });
    setOpen(false);
  };

  const num = (k: Key, label: string, extra?: string) => (
    <Field label={label} htmlFor={`d-${k}`} error={errors[k]}>
      <Input id={`d-${k}`} inputMode="numeric" value={form[k]} onChange={(e) => set(k, e.target.value)} className={`font-mono ${extra ?? ""}`} aria-invalid={!!errors[k]} />
    </Field>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{dataset ? "Edit dataset" : "Register dataset"}</DialogTitle>
            <DialogDescription>Metadata only — no files are uploaded in this prototype.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" htmlFor="d-name" error={errors.name}>
              <Input id="d-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="fraud-transactions" aria-invalid={!!errors.name} />
            </Field>
            {num("version", "Version")}
            {num("rows", "Rows")}
            {num("features", "Features")}
            <div className="sm:col-span-2">
              <Field label="Task" htmlFor="d-task" error={errors.task}>
                <Select value={form.task} onValueChange={(v) => set("task", v)}>
                  <SelectTrigger id="d-task" aria-invalid={!!errors.task}><SelectValue placeholder="Select task" /></SelectTrigger>
                  <SelectContent>{TASKS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
          </div>
          <fieldset className="grid grid-cols-3 gap-3">
            <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Split (%)</legend>
            {num("train", "Train")}
            {num("val", "Validation")}
            {num("test", "Test")}
          </fieldset>
          <Field label="Notes" htmlFor="d-notes" error={errors.notes}>
            <Textarea id="d-notes" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{dataset ? "Save changes" : "Register dataset"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}