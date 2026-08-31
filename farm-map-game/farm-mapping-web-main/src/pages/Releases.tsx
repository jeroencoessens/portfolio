import { useState } from "react";
import { Link } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { configUrl, loadConfigText, loadMeta, loadRegistry, loadSummary } from "../lib/api";
import type { RegistryEntry } from "../types";
import { num, pct, prettyDate } from "../lib/format";
import { downloadText } from "../lib/download";
import CountryDashboard from "../components/CountryDashboard";
import EvalBreakdown from "../components/EvalBreakdown";
import Footer from "../components/Footer";
import Spinner from "../components/Spinner";

/** The exact archived training config.yaml for this release, if one was
 * recorded -- collapsed by default since it's a long raw file, not
 * something most visitors need on first read. */
function ConfigViewer({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const cfg = useAsync(() => loadConfigText(id), [id]);
  if (!cfg.loading && cfg.data == null) return null;
  return (
    <details
      className="rounded-lg border border-gray-200"
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
    >
      <summary className="cursor-pointer select-none px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 hover:bg-gray-50">
        Full training configuration
      </summary>
      <div className="border-t border-gray-100 p-3">
        {cfg.loading ? (
          <Spinner label="Loading config…" />
        ) : (
          <>
            <pre className="scrollbar-thin max-h-96 overflow-auto rounded-md bg-gray-900 p-3 text-[11px] leading-relaxed text-gray-100">
              {cfg.data}
            </pre>
            <div className="mt-2 flex gap-3 text-xs">
              <a href={configUrl(id)} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                Open raw
              </a>
              <button
                onClick={() => downloadText(`${id}_config.yaml`, cfg.data ?? "", "text/yaml")}
                className="text-brand-600 hover:underline"
              >
                Download
              </button>
            </div>
          </>
        )}
      </div>
    </details>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2 text-center">
      <div className="text-lg font-bold text-brand-700">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-gray-500">{label}</div>
    </div>
  );
}

const MODE_LABEL: Record<string, string> = {
  binary: "Binary (farm / not-farm)",
  three_class: "3-class",
  four_class: "4-class (poultry / pigs / cattle)",
  multiclass: "Multiclass (7)",
};

function ReleaseDetails({ id }: { id: string }) {
  const meta = useAsync(() => loadMeta(id), [id]);
  const summary = useAsync(() => loadSummary(id), [id]);

  if (meta.loading || summary.loading) return <div className="py-4"><Spinner label="Loading metrics…" /></div>;
  if (!meta.data || !summary.data) return <p className="py-4 text-sm text-red-600">Failed to load release details.</p>;

  const h = meta.data.headline_metrics;
  return (
    <div className="mt-4 space-y-5">
      {meta.data.notes && <p className="text-sm leading-relaxed text-gray-600">{meta.data.notes}</p>}

      <div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Metric label="Accuracy" value={pct(h.accuracy)} />
          <Metric label="Precision" value={pct(h.precision)} />
          <Metric label="Recall" value={pct(h.recall)} />
          <Metric label="F1" value={pct(h.f1)} />
        </div>
        {meta.data.headline_source && (
          <p className="mt-1.5 text-[11px] text-gray-400">
            Headline = {meta.data.headline_source}. 3-class macro-averaged. See the full slice
            breakdown below.
          </p>
        )}
      </div>

      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500">
        <div><dt className="inline font-semibold">Label mode:</dt> <dd className="inline">{MODE_LABEL[meta.data.label_mode] ?? meta.data.label_mode}</dd></div>
        <div><dt className="inline font-semibold">Model:</dt> <dd className="inline">{meta.data.model}</dd></div>
        <div><dt className="inline font-semibold">Sites:</dt> <dd className="inline">{num(meta.data.n_points)}</dd></div>
        <div><dt className="inline font-semibold">Countries:</dt> <dd className="inline">{num(meta.data.n_countries)}</dd></div>
        <div><dt className="inline font-semibold">Labeled:</dt> <dd className="inline">{num(meta.data.labeled_count)}</dd></div>
      </dl>

      <EvalBreakdown summary={summary.data} classes={meta.data.classes} />

      <CountryDashboard rows={summary.data.per_country} />

      <ConfigViewer id={id} />

      <Link
        to={`/map?ds=${id}`}
        className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        View on map →
      </Link>
    </div>
  );
}

function ReleaseItem({ entry, defaultOpen }: { entry: RegistryEntry; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <li className="relative pl-8">
      {/* timeline dot + line */}
      <span className="absolute left-0 top-1.5 grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full border-2 border-white bg-brand-500 shadow" />
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start justify-between gap-3 text-left">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-ink">{entry.version}</h2>
              {defaultOpen && (
                <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                  Latest
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-gray-500">
              {prettyDate(entry.date)} · {num(entry.n_points)} sites · {num(entry.n_countries)} countries
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-lg font-bold text-brand-700">{pct(entry.headline.f1, 0)}</span>
              <span className="text-[11px] uppercase tracking-wide text-gray-400">F1</span>
            </span>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400">
              <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
            </svg>
          </div>
        </button>
        {open && <ReleaseDetails id={entry.id} />}
      </div>
    </li>
  );
}

export default function Releases() {
  const { data: registry, loading } = useAsync(loadRegistry, []);

  return (
    <div>
      <div className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Releases</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          Each model version we publish appears here with its headline accuracy and a per-country
          breakdown. Newest first.
        </p>

        {loading && <div className="mt-8"><Spinner label="Loading releases…" /></div>}

        {registry && (
          <ol className="mt-8 space-y-5 border-l-2 border-gray-200">
            {registry.datasets.map((d, i) => (
              <ReleaseItem key={d.id} entry={d} defaultOpen={i === 0} />
            ))}
          </ol>
        )}
      </div>
      <Footer />
    </div>
  );
}
