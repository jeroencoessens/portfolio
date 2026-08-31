import { useState } from "react";
import type { Meta, RegistryEntry, Summary } from "../types";
import type { Filters } from "../store/useAppStore";
import { num, pct, TIER_LABEL, TIER_ORDER } from "../lib/format";
import type { BasemapKind } from "../lib/mapStyle";

interface Props {
  meta: Meta;
  summary: Summary;
  filters: Filters;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  resetFilters: () => void;
  filteredCount: number;
  totalCount: number;
  basemap: BasemapKind;
  setBasemap: (b: BasemapKind) => void;
  datasets: RegistryEntry[];
  datasetId: string;
  onDatasetChange: (id: string) => void;
  onDownloadCSV: () => void;
  onDownloadGeoJSON: () => void;
  /** Complete column set for the whole release (points.csv.gz). Absent on
   * older releases exported before it was emitted. */
  fullCsvUrl?: string | null;
  /** True when the map payload omits audit-trail columns, so the client-side
   * exports above are narrower than the full dataset. */
  geojsonIsSlim?: boolean;
  onJump: (lngLat: [number, number]) => void;
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">{children}</label>
);

const selectCls =
  "w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

export default function FiltersPanel(p: Props) {
  const [open, setOpen] = useState(true);
  const [search, setSearch] = useState("");

  const countries = p.summary.per_country.map((c) => c.country);
  const tiers = TIER_ORDER.filter((t) => p.summary.by_confidence[t]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const m = search.trim().match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/);
    if (m) {
      p.onJump([parseFloat(m[2]), parseFloat(m[1])]); // "lat, lng" → [lng, lat]
      return;
    }
    const hit = countries.find((c) => c.toLowerCase() === search.trim().toLowerCase());
    if (hit) p.setFilter("country", hit);
  };

  return (
    <div className="pointer-events-auto absolute left-3 top-3 z-10 w-72 max-w-[calc(100vw-1.5rem)]">
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
        {/* Dataset switcher + collapse */}
        <div className="flex items-center gap-2 border-b border-gray-100 p-3">
          <select
            value={p.datasetId}
            onChange={(e) => p.onDatasetChange(e.target.value)}
            className={selectCls + " font-semibold"}
            aria-label="Dataset"
          >
            {p.datasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.version}
              </option>
            ))}
          </select>
          <button
            onClick={() => setOpen((o) => !o)}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100"
            aria-label={open ? "Collapse filters" : "Expand filters"}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
            </svg>
          </button>
        </div>

        {/* Count */}
        <div className="bg-brand-50 px-3 py-2 text-sm text-brand-800">
          <span className="font-bold">{num(p.filteredCount)}</span> of {num(p.totalCount)} sites shown
        </div>

        {open && (
          <div className="scrollbar-thin max-h-[calc(100vh-13rem)] space-y-3 overflow-y-auto p-3">
            {/* Search */}
            <form onSubmit={submitSearch}>
              <Label>Search</Label>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                list="country-list"
                placeholder="Country, or 'lat, lng'"
                className={selectCls}
              />
              <datalist id="country-list">
                {countries.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </form>

            {/* Country */}
            <div>
              <Label>Country</Label>
              <select
                value={p.filters.country}
                onChange={(e) => p.setFilter("country", e.target.value)}
                className={selectCls}
              >
                <option value="all">All countries ({p.summary.n_countries})</option>
                {p.summary.per_country.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country} ({num(c.n)})
                  </option>
                ))}
              </select>
            </div>

            {/* Predicted class */}
            <div>
              <Label>Predicted class</Label>
              <select
                value={p.filters.cls}
                onChange={(e) => p.setFilter("cls", e.target.value)}
                className={selectCls}
              >
                <option value="all">All classes</option>
                {p.meta.classes.map((c) => (
                  <option key={c.index} value={String(c.index)}>
                    {c.name} ({num(p.summary.by_class[String(c.index)] ?? 0)})
                  </option>
                ))}
              </select>
            </div>

            {/* Confidence tier */}
            <div>
              <Label>Confidence tier</Label>
              <select
                value={p.filters.tier}
                onChange={(e) => p.setFilter("tier", e.target.value)}
                className={selectCls}
              >
                <option value="all">Any confidence</option>
                {tiers.map((t) => (
                  <option key={t} value={t}>
                    {TIER_LABEL[t]} ({num(p.summary.by_confidence[t])})
                  </option>
                ))}
              </select>
            </div>

            {/* Min score */}
            <div>
              <Label>Minimum score: {pct(p.filters.minScore, 0)}</Label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={p.filters.minScore}
                onChange={(e) => p.setFilter("minScore", parseFloat(e.target.value))}
                className="w-full accent-brand-600"
              />
            </div>

            {/* Labeled */}
            <div>
              <Label>Ground truth</Label>
              <div className="grid grid-cols-3 overflow-hidden rounded-md border border-gray-300 text-xs">
                {(["all", "labeled", "unlabeled"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => p.setFilter("labeled", v)}
                    className={`px-2 py-1.5 capitalize transition-colors ${
                      p.filters.labeled === v ? "bg-brand-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Basemap */}
            <div>
              <Label>Basemap</Label>
              <div className="grid grid-cols-2 overflow-hidden rounded-md border border-gray-300 text-xs">
                {(["light", "satellite"] as const).map((b) => (
                  <button
                    key={b}
                    onClick={() => p.setBasemap(b)}
                    className={`px-2 py-1.5 capitalize transition-colors ${
                      p.basemap === b ? "bg-brand-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Downloads + reset */}
            <div className="space-y-2 border-t border-gray-100 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={p.onDownloadCSV}
                  className="rounded-md border border-gray-300 px-2 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Download CSV
                </button>
                <button
                  onClick={p.onDownloadGeoJSON}
                  className="rounded-md border border-gray-300 px-2 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Download GeoJSON
                </button>
              </div>
              {p.fullCsvUrl && (
                <a
                  href={p.fullCsvUrl}
                  download
                  className="block rounded-md border border-brand-300 bg-brand-50 px-2 py-1.5 text-center text-xs font-medium text-brand-700 hover:bg-brand-100"
                >
                  Full dataset — every column ↓
                </a>
              )}
              <p className="text-[10px] leading-snug text-gray-400">
                {p.geojsonIsSlim
                  ? "The two buttons above export the points currently shown, with the fields the map loads. The full dataset is every row and every source column."
                  : "The buttons above export the points currently shown."}
              </p>
              <button
                onClick={p.resetFilters}
                className="w-full rounded-md px-2 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
              >
                Reset filters
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
