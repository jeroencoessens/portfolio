import { useMemo, useState } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ClassDef, SplitBlock, Summary } from "../types";
import { num, pct } from "../lib/format";

type View = "multi" | "farm";

/** Display order + copy for the evaluation slices we surface. */
const SLICE_ORDER = ["eval", "qual_eval", "generalization", "test"] as const;
const SLICE_META: Record<string, { title: string; tag: string; ood: boolean; desc: string }> = {
  eval: {
    title: "Deployment sample",
    tag: "in-distribution",
    ood: false,
    desc: "Representative sample across the five training countries — the closest proxy to real-world deployment quality.",
  },
  qual_eval: {
    title: "Worldwide evaluation",
    tag: "out-of-distribution",
    ood: true,
    desc: "Rachel's qualitative-evaluation pool: labelled clusters across ~150 countries, scored but never trained on. The broadest measure of how the model holds up outside the training countries.",
  },
  generalization: {
    title: "Generalization",
    tag: "out-of-distribution",
    ood: true,
    desc: "Held-out countries the model never saw in training: Bangladesh & Nigeria.",
  },
  test: {
    title: "Held-out test",
    tag: "in-distribution",
    ood: false,
    desc: "Standard held-out split from the training countries — the easiest, most optimistic slice.",
  },
};

interface StatSet {
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

function sliceStats(block: SplitBlock, view: View): StatSet {
  if (view === "farm" && block.collapsed) {
    const c = block.collapsed;
    return { accuracy: c.accuracy ?? null, precision: c.precision ?? null, recall: c.recall ?? null, f1: c.f1 ?? null };
  }
  const m = block.metrics;
  return {
    accuracy: m.accuracy ?? null,
    precision: m.macro?.precision ?? null,
    recall: m.macro?.recall ?? null,
    f1: m.macro?.f1 ?? null,
  };
}

const countryF1 = (row: { f1: number | null; farm?: { f1: number | null } }, view: View): number | null =>
  view === "farm" ? row.farm?.f1 ?? null : row.f1;

function Tile({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-lg px-3 py-2 text-center ${strong ? "bg-brand-50" : "bg-gray-50"}`}>
      <div className={`text-lg font-bold tabular-nums ${strong ? "text-brand-700" : "text-gray-700"}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-gray-500">{label}</div>
    </div>
  );
}

function SliceCard({
  split,
  block,
  view,
  classes,
}: {
  split: string;
  block: SplitBlock;
  view: View;
  classes: ClassDef[];
}) {
  const meta = SLICE_META[split] ?? { title: split, tag: "", ood: false, desc: "" };
  const s = sliceStats(block, view);
  const countries = [...block.per_country].sort((a, b) => (countryF1(b, view) ?? -1) - (countryF1(a, view) ?? -1));

  return (
    <div className={`rounded-xl border p-4 shadow-sm ${meta.ood ? "border-amber-300 bg-amber-50/40" : "border-gray-200 bg-white"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h5 className="text-sm font-bold text-ink">{meta.title}</h5>
          <p className="mt-0.5 text-xs leading-snug text-gray-500">{meta.desc}</p>
        </div>
        {meta.tag && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              meta.ood ? "bg-amber-200 text-amber-900" : "bg-brand-100 text-brand-700"
            }`}
          >
            {meta.tag}
          </span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Tile label="Accuracy" value={pct(s.accuracy)} />
        <Tile label="Precision" value={pct(s.precision)} />
        <Tile label="Recall" value={pct(s.recall)} />
        <Tile label="F1" value={pct(s.f1)} strong />
      </div>

      {/* Per-class F1 (multi-class view only) */}
      {view === "multi" && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {classes.map((c) => {
            const f1 = block.metrics.per_class?.[String(c.index)]?.f1 ?? null;
            return (
              <span
                key={c.index}
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600"
              >
                <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                {c.name}: <span className="font-semibold tabular-nums">{pct(f1, 0)}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Per-country within the slice */}
      <div className="mt-3 overflow-hidden rounded-lg border border-gray-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-2 py-1 font-semibold">Country</th>
              <th className="px-2 py-1 text-right font-semibold">Sites</th>
              <th className="px-2 py-1 text-right font-semibold">{view === "farm" ? "Farm F1" : "Macro F1"}</th>
            </tr>
          </thead>
          <tbody>
            {countries.map((r) => (
              <tr key={r.country} className="border-t border-gray-100">
                <td className="px-2 py-1 text-gray-700">{r.country}</td>
                <td className="px-2 py-1 text-right tabular-nums text-gray-500">{num(r.n)}</td>
                <td className="px-2 py-1 text-right tabular-nums font-medium">{pct(countryF1(r, view))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-[11px] text-gray-400">{num(block.n_labeled)} labeled sites</p>
    </div>
  );
}

export default function EvalBreakdown({ summary, classes }: { summary: Summary; classes: ClassDef[] }) {
  const bySplit = summary.by_split;
  const hasCollapsed = !!summary.collapsed_overall;
  const [view, setView] = useState<View>("multi");

  const slices = useMemo(
    () => SLICE_ORDER.filter((k) => bySplit?.[k]).map((k) => [k, bySplit![k]] as const),
    [bySplit],
  );

  const chartData = useMemo(
    () =>
      slices.map(([k, b]) => ({
        name: SLICE_META[k]?.title ?? k,
        ood: SLICE_META[k]?.ood ?? false,
        f1: sliceStats(b, view).f1,
      })),
    [slices, view],
  );

  if (!bySplit || slices.length === 0) return null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-gray-800">Accuracy by data slice</h4>
          <p className="mt-0.5 text-xs text-gray-500">
            How the model does on the deployment sample vs the held-out out-of-distribution countries.
          </p>
        </div>
        {hasCollapsed && (
          <div className="inline-flex overflow-hidden rounded-lg border border-gray-300 text-xs font-semibold">
            <button
              onClick={() => setView("multi")}
              className={`px-3 py-1.5 ${view === "multi" ? "bg-brand-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
            >
              {classes.length}-class
            </button>
            <button
              onClick={() => setView("farm")}
              className={`px-3 py-1.5 ${view === "farm" ? "bg-brand-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
            >
              Farm vs Not-farm
            </button>
          </div>
        )}
      </div>

      {/* Slice comparison bar */}
      <div className="mt-4">
        <ResponsiveContainer width="100%" height={Math.max(120, chartData.length * 44)}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 40 }}>
            <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => pct(v, 0)} fontSize={11} />
            <YAxis type="category" dataKey="name" width={130} fontSize={11} />
            <Tooltip formatter={(v: number) => [pct(v), view === "farm" ? "Farm F1" : "Macro F1"]} />
            <Bar dataKey="f1" radius={[0, 3, 3, 0]}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.ood ? "#e0a32e" : "#2f8f4e"} />
              ))}
              <LabelList dataKey="f1" position="right" formatter={(v: number) => pct(v, 0)} fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Slice cards */}
      <div className="mt-2 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slices.map(([k, b]) => (
          <SliceCard key={k} split={k} block={b} view={view} classes={classes} />
        ))}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-gray-400">
        {view === "farm"
          ? "Farm vs Not-farm collapses every farm class into a single “farm” class. Metrics are for the farm (positive) class; one point per site."
          : `${classes.length}-class metrics are macro-averaged over ${classes.map((c) => c.name).join(" / ")}; one point per site.`}{" "}
        Out-of-distribution slices are shown in amber.
      </p>
    </div>
  );
}
