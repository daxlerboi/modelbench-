import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Field, PageHeader, Panel } from "@/components/app/page";
import { ConfirmDelete } from "@/components/app/confirm-delete";
import { actions, useStore } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — ModelBench" },
      { name: "description", content: "Profile, workspace appearance and demo data settings." },
      { property: "og:title", content: "Settings — ModelBench" },
      { property: "og:description", content: "Profile, workspace appearance and demo data settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state } = useStore();
  const [name, setName] = useState(state.settings.displayName);
  const [ws, setWs] = useState(state.settings.workspace);
  const [errors, setErrors] = useState<{ name?: string; ws?: string }>({});
  useEffect(() => { setName(state.settings.displayName); setWs(state.settings.workspace); }, [state.settings.displayName, state.settings.workspace]);

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { name?: string; ws?: string } = {};
    if (!name.trim()) errs.name = "Enter a display name";
    if (!ws.trim()) errs.ws = "Enter a workspace name";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    actions.updateSettings({ displayName: name.trim(), workspace: ws.trim() });
    toast.success("Profile saved");
  };

  return (
    <>
      <PageHeader title="Settings" description="Stored locally in this browser." />
      <div className="grid max-w-3xl gap-4">
        <Panel title="Profile & workspace">
          <form onSubmit={saveProfile} noValidate className="grid gap-3 sm:grid-cols-2">
            <Field label="Display name" htmlFor="s-name" error={errors.name}><Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
            <Field label="Workspace name" htmlFor="s-ws" error={errors.ws}><Input id="s-ws" value={ws} onChange={(e) => setWs(e.target.value)} maxLength={60} /></Field>
            <div className="sm:col-span-2"><Button type="submit" size="sm">Save profile</Button></div>
          </form>
        </Panel>
        <Panel title="Appearance">
          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-xs font-medium text-muted-foreground">Theme</legend>
              <RadioGroup value={state.settings.theme} onValueChange={(v) => actions.updateSettings({ theme: v as "dark" | "light" })}>
                <div className="flex items-center gap-2"><RadioGroupItem value="dark" id="t-dark" /><Label htmlFor="t-dark">Dark</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="light" id="t-light" /><Label htmlFor="t-light">Light</Label></div>
              </RadioGroup>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-xs font-medium text-muted-foreground">Density</legend>
              <RadioGroup value={state.settings.density} onValueChange={(v) => actions.updateSettings({ density: v as "compact" | "comfortable" })}>
                <div className="flex items-center gap-2"><RadioGroupItem value="compact" id="d-compact" /><Label htmlFor="d-compact">Compact</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="comfortable" id="d-comf" /><Label htmlFor="d-comf">Comfortable</Label></div>
              </RadioGroup>
            </fieldset>
          </div>
        </Panel>
        <Panel title="Demo data">
          <p className="text-sm text-muted-foreground">
            All records live in this browser's local storage. Resetting replaces every model, dataset and experiment — including ones you added — with the original seeded demo records. Profile and appearance are kept.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ConfirmDelete title="Reset demo data?" description="Your added and edited models, datasets and experiments will be permanently replaced with the seeded demo records."
              confirmLabel="Reset data" onConfirm={() => { actions.resetDemo(); toast.success("Demo data restored"); }}
              trigger={<Button size="sm" variant="destructive"><RotateCcw className="size-3.5" />Reset demo data</Button>} />
            <span className="font-mono text-xs text-muted-foreground">{state.experiments.length} experiments · {state.models.length} models · {state.datasets.length} datasets</span>
          </div>
        </Panel>
      </div>
    </>
  );
}