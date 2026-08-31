import { Link } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { loadRegistry } from "../lib/api";
import { num, pct, prettyDate } from "../lib/format";
import Footer from "../components/Footer";
import Spinner from "../components/Spinner";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-5 py-4 text-center shadow-sm">
      <div className="text-2xl font-bold text-brand-700">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-gray-500">{label}</div>
    </div>
  );
}

const features = [
  {
    title: "Every prediction is clickable",
    body: "Open any detected site to see the model's confidence, per-class probabilities, the ground-truth label where we have one, and a one-click jump to Google Maps satellite view.",
  },
  {
    title: "Filter and search the globe",
    body: "Narrow the map by country, confidence tier, predicted class, or labeled-vs-unlabeled — then download exactly what you see as CSV or GeoJSON.",
  },
  {
    title: "Track accuracy per release",
    body: "Each model version is published on a timeline with headline metrics and a per-country accuracy breakdown, so progress is transparent.",
  },
];

export default function Home() {
  const { data: registry, loading } = useAsync(loadRegistry, []);
  const latest = registry?.datasets[0] ?? null;

  return (
    <div className="h-full">
      {/* Hero */}
      <section className="bg-gradient-to-b from-brand-50 to-white px-6 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
            Open research · satellite + machine learning
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Mapping the world's livestock farms from space
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600">
            We train computer-vision models on Sentinel-2 satellite imagery to locate animal
            farming facilities across the planet — and publish every prediction here for anyone
            to explore, scrutinise, and build on.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/map"
              className="rounded-lg bg-brand-600 px-6 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
            >
              Explore the map →
            </Link>
            <Link
              to="/releases"
              className="rounded-lg border border-gray-300 bg-white px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              See releases
            </Link>
          </div>
        </div>

        {/* Headline stats */}
        <div className="mx-auto mt-12 max-w-3xl">
          {loading && (
            <div className="flex justify-center">
              <Spinner label="Loading latest release…" />
            </div>
          )}
          {latest && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat value={num(latest.n_points)} label="sites mapped" />
                <Stat value={num(latest.n_countries)} label="countries" />
                <Stat value={pct(latest.headline.f1, 0)} label="model F1" />
                <Stat value={pct(latest.headline.accuracy, 0)} label="accuracy" />
              </div>
              <p className="mt-3 text-center text-xs text-gray-400">
                Latest release: <span className="font-medium text-gray-500">{latest.version}</span>{" "}
                · {prettyDate(latest.date)}
              </p>
            </>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-14">
        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-ink">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Disclaimer band */}
      <section className="bg-amber-50 px-6 py-8">
        <div className="mx-auto max-w-3xl text-center text-sm text-amber-900">
          <strong>A note on responsible use.</strong> These are automated model predictions, not a
          verified registry. They will contain false positives and miss real facilities. Please
          read the{" "}
          <Link to="/about" className="font-semibold underline">
            methodology and limitations
          </Link>{" "}
          before drawing conclusions.
        </div>
      </section>

      <Footer />
    </div>
  );
}
