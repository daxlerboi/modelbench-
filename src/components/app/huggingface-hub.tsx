import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Download, Heart, Loader2, Plus, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { actions, useStore } from "@/lib/store";
import type { Dataset, Model } from "@/lib/types";

type Kind = "models" | "datasets";
interface HubItem {
  id: string; downloads?: number; likes?: number; pipeline_tag?: string; library_name?: string;
  tags?: string[]; cardData?: { description?: string; license?: string }; gated?: boolean | string;
}
const fmt = (n?: number) => typeof n === "number" ? n.toLocaleString() : "—";
const datasetTask = (tags: string[] = []) => tags.find(t => t.startsWith("task_categories:"))?.slice(15).replaceAll("-", " ") || "Hugging Face dataset";

export function HuggingFaceHub({ kind }: { kind: Kind }) {
  const { state } = useStore();
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [items, setItems] = useState<HubItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      try {
        const params = new URLSearchParams({ limit: "24", sort: "downloads", direction: "-1", full: "true" });
        if (query) params.set("search", query);
        const response = await fetch(`https://huggingface.co/api/${kind}?${params}`, { signal: controller.signal, headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error(response.status === 429 ? "Hugging Face rate limit reached. Retry shortly." : `Hugging Face returned HTTP ${response.status}.`);
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Unexpected Hugging Face response.");
        setItems(data as HubItem[]);
      } catch (e) {
        if (e instanceof Error && e.name !== "AbortError") setError(e.message);
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void load();
    return () => controller.abort();
  }, [kind, query, refresh]);

  const isImported = (id: string) => {
    const key = `hf-${id.replaceAll("/", "--")}`;
    return kind === "models" ? state.models.some(x => x.id === key) : state.datasets.some(x => x.id === key);
  };
  const importItem = (item: HubItem) => {
    const id = `hf-${item.id.replaceAll("/", "--")}`;
    if (kind === "models") {
      const model: Model = { id, name: item.id, framework: item.library_name || "Hugging Face", task: item.pipeline_tag || "Unspecified task", version: "Hub", status: "development", description: item.cardData?.description || "Imported Hub metadata; model weights and inference are not downloaded.", createdAt: new Date().toISOString() };
      actions.saveModel(model);
    } else {
      const dataset: Dataset = { id, name: item.id, version: "Hub", rows: 0, features: 0, task: datasetTask(item.tags), split: { train: 0, val: 0, test: 0 }, notes: "Metadata only. Dataset files have not been downloaded; row, feature and split counts are unknown.", createdAt: new Date().toISOString() };
      actions.saveDataset(dataset);
    }
    toast.success(kind === "models" ? "Model added to registry" : "Dataset added to registry", { description: item.id });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); setQuery(term.trim()); };

  return <section className="mb-6 rounded-lg border bg-card">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
      <div><div className="flex items-center gap-2"><h2 className="text-sm font-semibold">Hugging Face Hub</h2><Badge variant="secondary" className="text-[10px]">Live public data</Badge></div><p className="mt-1 text-xs text-muted-foreground">Discover public {kind} and import metadata into your local registry.</p></div>
      <a href={kind === "models" ? "https://huggingface.co/models" : "https://huggingface.co/datasets"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">Browse Hub <ArrowUpRight className="size-3" /></a>
    </div>
    <div className="p-4">
      <form onSubmit={submit} className="mb-4 flex gap-2">
        <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={term} onChange={e => setTerm(e.target.value)} placeholder={kind === "models" ? "Search Qwen, Llama, text-generation…" : "Search reasoning, translation datasets…"} className="h-9 pl-9" aria-label={`Search Hugging Face ${kind}`} /></div>
        <Button type="submit" size="sm" className="h-9"><Search className="size-3.5" />Search</Button>
        <Button type="button" size="icon" variant="outline" className="size-9 shrink-0" aria-label="Refresh results" onClick={() => setRefresh(x => x + 1)}><RefreshCw className="size-3.5" /></Button>
      </form>
      {loading ? <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground" role="status"><Loader2 className="size-4 animate-spin" />Loading Hub results…</div>
      : error ? <div className="rounded-md border border-destructive/30 p-4 text-sm"><p className="font-medium">Couldn't load Hugging Face results</p><p className="mt-1 text-muted-foreground">{error}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => setRefresh(x => x + 1)}>Try again</Button></div>
      : !items.length ? <p className="py-8 text-center text-sm text-muted-foreground">No matching public repositories.</p>
      : <><div className="mb-2 flex justify-between text-[11px] text-muted-foreground"><span>{items.length} results · sorted by downloads</span><span>huggingface.co</span></div><div className="grid gap-2 md:grid-cols-2">
        {items.map(item => <article key={item.id} className="min-w-0 rounded-md border p-3">
          <div className="flex items-start justify-between gap-2"><div className="min-w-0"><a href={`https://huggingface.co/${kind === "models" ? "" : "datasets/"}${item.id}`} target="_blank" rel="noreferrer" className="break-all text-sm font-medium hover:text-primary hover:underline">{item.id} <ArrowUpRight className="inline size-3" /></a><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.cardData?.description || (kind === "models" ? item.pipeline_tag || item.library_name || "Model repository" : datasetTask(item.tags))}</p></div>
            <Button size="sm" variant={isImported(item.id) ? "secondary" : "outline"} className="h-7 shrink-0 px-2 text-xs" disabled={isImported(item.id)} onClick={() => importItem(item)}>{isImported(item.id) ? "Added" : <><Plus className="size-3" />Import</>}</Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground"><span className="inline-flex items-center gap-1"><Download className="size-3" />{fmt(item.downloads)}</span><span className="inline-flex items-center gap-1"><Heart className="size-3" />{fmt(item.likes)}</span>{item.pipeline_tag && <Badge variant="outline" className="text-[10px]">{item.pipeline_tag}</Badge>}{item.cardData?.license && <span>License: {item.cardData.license}</span>}{item.gated && <Badge variant="secondary" className="text-[10px]">Gated</Badge>}</div>
        </article>)}
      </div></>}
      <p className="mt-3 border-t pt-3 text-[11px] leading-relaxed text-muted-foreground">Uses Hugging Face's public read API. No token, paid inference, model download or remote compute is used. Importing saves metadata only; check repository licenses and access requirements before use.</p>
    </div>
  </section>;
}
