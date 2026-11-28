import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Boxes, Database, FlaskConical, GitCompare, LayoutDashboard, Moon, Plus, Search, Settings, Sun } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { actions, initStore, useStore } from "@/lib/store";
import { DemoBadge } from "./status-badge";

const NAV = [
  { title: "Overview", url: "/", icon: LayoutDashboard },
  { title: "Experiments", url: "/experiments", icon: FlaskConical },
  { title: "Compare", url: "/compare", icon: GitCompare },
  { title: "Models", url: "/models", icon: Boxes },
  { title: "Datasets", url: "/datasets", icon: Database },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

function Logo() {
  return (
    <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { state } = useStore();
  const isActive = (url: string) => (url === "/" ? path === "/" : path.startsWith(url));
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 py-1">
          <Logo />
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold">ModelBench</p>
            <p className="truncate text-[11px] text-muted-foreground">{state.settings.workspace}</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
                    <Link to={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="rounded-md border border-warning/30 bg-warning/5 p-2 text-[11px] leading-snug text-muted-foreground group-data-[collapsible=icon]:hidden">
          <DemoBadge className="mb-1" />
          <p>Metrics are seeded or manually entered. No training backend is connected.</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { state } = useStore();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const go = (fn: () => void) => { setOpen(false); fn(); };
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="h-8 w-full justify-start gap-2 text-muted-foreground sm:w-72" aria-label="Search experiments, models and datasets">
        <Search className="size-3.5" />
        <span className="truncate">Search…</span>
        <kbd className="ml-auto hidden rounded border px-1 font-mono text-[10px] sm:inline">⌘K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search experiments, models, datasets…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Experiments">
            {state.experiments.map((e) => (
              <CommandItem key={e.id} value={`exp ${e.name} ${e.id}`} onSelect={() => go(() => navigate({ to: "/experiments/$id", params: { id: e.id } }))}>
                <FlaskConical /> {e.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Models">
            {state.models.map((m) => (
              <CommandItem key={m.id} value={`model ${m.name} ${m.framework}`} onSelect={() => go(() => navigate({ to: "/models", search: { q: m.name } }))}>
                <Boxes /> {m.name} <span className="ml-auto font-mono text-xs text-muted-foreground">v{m.version}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Datasets">
            {state.datasets.map((d) => (
              <CommandItem key={d.id} value={`dataset ${d.name}`} onSelect={() => go(() => navigate({ to: "/datasets", search: { q: d.name } }))}>
                <Database /> {d.name} <span className="ml-auto font-mono text-xs text-muted-foreground">v{d.version}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Pages">
            {NAV.map((n) => (
              <CommandItem key={n.url} value={`page ${n.title}`} onSelect={() => go(() => navigate({ to: n.url }))}>
                <n.icon /> {n.title}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, state } = useStore();
  useEffect(() => { initStore(); }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", state.settings.theme === "dark");
  }, [state.settings.theme]);
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur">
          <SidebarTrigger aria-label="Toggle navigation" />
          <div className="min-w-0 flex-1"><GlobalSearch /></div>
          <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={state.settings.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={state.settings.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={() => actions.updateSettings({ theme: state.settings.theme === "dark" ? "light" : "dark" })}>
            {state.settings.theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <DemoBadge className="hidden shrink-0 sm:inline-flex" />
          <Button asChild size="sm" className="h-8 shrink-0">
            <Link to="/experiments/new"><Plus className="size-3.5" /><span className="hidden sm:inline">New experiment</span></Link>
          </Button>
        </header>
        <main className={state.settings.density === "compact" ? "p-4 md:p-6" : "p-5 md:p-8"}>
          {ready ? children : (
            <div className="space-y-4" aria-busy="true" aria-label="Loading workspace">
              <Skeleton className="h-7 w-48" />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
              <Skeleton className="h-72" />
            </div>
          )}
        </main>
      </SidebarInset>
      <Toaster theme={state.settings.theme} position="bottom-right" />
    </SidebarProvider>
  );
}