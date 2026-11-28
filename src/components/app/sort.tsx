import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

export type SortState<K extends string> = { key: K; dir: "asc" | "desc" };

export function SortHeader<K extends string>({ label, k, sort, onSort, align = "left" }: {
  label: string; k: K; sort: SortState<K>; onSort: (s: SortState<K>) => void; align?: "left" | "right";
}) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort({ key: k, dir: active && sort.dir === "desc" ? "asc" : "desc" })}
      className={`inline-flex items-center gap-1 whitespace-nowrap hover:text-foreground ${align === "right" ? "flex-row-reverse" : ""} ${active ? "text-foreground" : ""}`}
      aria-label={`Sort by ${label}`}
    >
      {label}<Icon className="size-3 opacity-60" />
    </button>
  );
}

export function compare(a: string | number, b: string | number, dir: "asc" | "desc") {
  const r = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
  return dir === "asc" ? r : -r;
}