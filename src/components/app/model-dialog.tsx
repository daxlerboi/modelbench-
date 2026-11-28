import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { actions, newId, useStore } from "@/lib/store";
import { FRAMEWORKS, MODEL_STATUSES, TASKS, type Model, type ModelStatus } from "@/lib/types";
import { Field } from "./page";

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60).regex(/^[a-z0-9][a-z0-9._-]*$/i, "Use letters, numbers, dots, dashes or underscores"),
  framework: z.string().min(1, "Choose a framework"),
  task: z.string().min(1, "Choose a task"),
  version: z.string().trim().regex(/^\d+\.\d+\.\d+$/, "Use semantic versioning, e.g. 1.0.0"),
  status: z.enum(["development", "staging", "production", "archived"]),
  description: z.string().max(300, "Keep under 300 characters"),
});
type Form = z.infer<typeof schema>;
const empty: Form = { name: "", framework: "", task: "", version: "1.0.0", status: "development", description: "" };

export function ModelDialog({ model, trigger }: { model?: Model; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const { state } = useStore();
  useEffect(() => {
    if (open) { setForm(model ? { ...model } : empty); setErrors({}); }
  }, [open, model]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) {
      const errs: Partial<Record<keyof Form, string>> = {};
      for (const i of r.error.issues) { const k = i.path[0] as keyof Form; errs[k] ??= i.message; }
      setErrors(errs);
      return;
    }
    const dup = state.models.find((m) => m.name === r.data.name && m.version === r.data.version && m.id !== model?.id);
    if (dup) { setErrors({ version: "This name and version already exist" }); return; }
    actions.saveModel({ ...r.data, id: model?.id ?? newId("mdl"), createdAt: model?.createdAt ?? new Date().toISOString() });
    toast.success(model ? "Model updated" : "Model registered", { description: `${r.data.name} v${r.data.version}` });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{model ? "Edit model" : "Register model"}</DialogTitle>
            <DialogDescription>Registry entry only — no artifacts are uploaded in this prototype.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" htmlFor="m-name" error={errors.name}>
              <Input id="m-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="fraud-xgb" aria-invalid={!!errors.name} />
            </Field>
            <Field label="Version" htmlFor="m-version" error={errors.version}>
              <Input id="m-version" value={form.version} onChange={(e) => set("version", e.target.value)} className="font-mono" aria-invalid={!!errors.version} />
            </Field>
            <Field label="Framework" htmlFor="m-fw" error={errors.framework}>
              <Select value={form.framework} onValueChange={(v) => set("framework", v)}>
                <SelectTrigger id="m-fw" aria-invalid={!!errors.framework}><SelectValue placeholder="Select framework" /></SelectTrigger>
                <SelectContent>{FRAMEWORKS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Task" htmlFor="m-task" error={errors.task}>
              <Select value={form.task} onValueChange={(v) => set("task", v)}>
                <SelectTrigger id="m-task" aria-invalid={!!errors.task}><SelectValue placeholder="Select task" /></SelectTrigger>
                <SelectContent>{TASKS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Status" htmlFor="m-status">
              <Select value={form.status} onValueChange={(v) => set("status", v as ModelStatus)}>
                <SelectTrigger id="m-status"><SelectValue /></SelectTrigger>
                <SelectContent>{MODEL_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Description" htmlFor="m-desc" error={errors.description}>
            <Textarea id="m-desc" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{model ? "Save changes" : "Register model"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}