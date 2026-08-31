import { useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CountryRow } from "../types";
import { num, pct } from "../lib/format";

type SortKey = "n" | "n_labeled" | "accuracy" | "f1" | "precision" | "recall";

const COLS: { key: SortKey; label: string; metric?: boolean }[] = [
  { key: "n", label: "Sites" },
  { key: "n_labeled", label: "Labeled" },
  { key: "accuracy", label: "Accuracy", metric: true },
  { key: "f1", label: "F1", metric: true },
  { key: "precision", label: "Precision", metric: true },
  { key: "recall", label: "Recall", metric: true },
];

export default function CountryDashboard({ rows }: { rows: CountryRow[] }) {
  const [sort, setSort] = useState<SortKey>("n");

  const sorted = [...rows].sort((a, b) => (Number(b[sort] ?? -1) - Number(a[sort] ?? -1)));
  const top = [...rows].sort((a, b) => b.n - a.n).slice(0, 15).reverse();

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Bar chart: site count by country */}
      <div>
        <h4 className="mb-2 text-sm font-semibold text-gray-700">Top countries by site count</h4>
        <ResponsiveContainer width="100%" height={Math.max(280, top.length * 22)}>
          <BarChart data={top} layout="vertical" margin={{ left: 8, right: 16 }}>
            <XAxis type="number" tickFormatter={(v) => num(v)} fontSize={11} />
            <YAxis type="category" dataKey="country" width={110} fontSize={11} />
            <Tooltip formatter={(v: number) => [num(v), "sites"]} />
            <Bar dataKey="n" radius={[0, 3, 3, 0]}>
              {top.map((_, i) => (
                <Cell key={i} fill="#2f8f4e" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sortable table */}
      <div>
        <h4 className="mb-2 text-sm font-semibold text-gray-700">
          Per-country breakdown{" "}
          <span className="font-normal text-gray-400">(metrics shown where ground truth exists)</span>
        </h4>
        <div className="scrollbar-thin max-h-[360px] overflow-y-auto rounded-lg border border-gray-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-gray-50 text-gray-500">
              <tr>
                <th className="px-2 py-1.5 font-semibold">Country</th>
                {COLS.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => setSort(c.key)}
                    className={`cursor-pointer px-2 py-1.5 text-right font-semibold hover:text-brand-600 ${
                      sort === c.key ? "text-brand-700" : ""
                    }`}
                  >
                    {c.label} {sort === c.key ? "▾" : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.country} className="border-t border-gray-100">
                  <td className="px-2 py-1.5 text-gray-700">{r.country}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{num(r.n)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums text-gray-500">{num(r.n_labeled)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.n_labeled ? pct(r.accuracy) : "—"}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.n_labeled ? pct(r.f1) : "—"}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.n_labeled ? pct(r.precision) : "—"}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{r.n_labeled ? pct(r.recall) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
