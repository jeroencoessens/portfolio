import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { dataUrl, loadMeta, loadPoints, loadRegistry, loadSummary } from "../lib/api";
import { useAppStore, DEFAULT_FILTERS, type Filters } from "../store/useAppStore";
import { matchesFilters } from "../lib/filters";
import { downloadText, featuresToCSV, featuresToGeoJSON } from "../lib/download";
import type { PointProps } from "../types";
import type { BasemapKind } from "../lib/mapStyle";
import FarmMap from "../map/FarmMap";
import FiltersPanel from "../map/FiltersPanel";
import DetailPanel from "../map/DetailPanel";
import Legend from "../map/Legend";
import Spinner from "../components/Spinner";

type PointFC = GeoJSON.FeatureCollection<GeoJSON.Point, PointProps>;

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="grid h-full place-items-center bg-gray-50">{children}</div>;
}

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const { datasetId, setDatasetId, filters, setFilter, setFilters, resetFilters, selected, setSelected } =
    useAppStore();
  const [basemap, setBasemap] = useState<BasemapKind>("light");
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);
  const hydrated = useRef(false);
  const selHydrated = useRef(false);

  // Capture a deep-linked ?sel= at mount, before anything can rewrite the URL.
  // The sync effect below fires as soon as the dataset resolves, which is long
  // before the (async) points file finishes loading -- so by the time the
  // hydration effect could look the id up, `sel` had already been stripped from
  // the address bar and the deep link silently did nothing.
  const [deepLinkSel] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get("sel"),
  );
  const [selReady, setSelReady] = useState(false);

  const { data: registry } = useAsync(loadRegistry, []);

  // Pick the active dataset: URL ?ds= → store → newest in registry.
  useEffect(() => {
    if (!registry || datasetId) return;
    const fromUrl = params.get("ds");
    const valid = registry.datasets.find((d) => d.id === fromUrl);
    setDatasetId(valid?.id ?? registry.datasets[0]?.id ?? null);
  }, [registry, datasetId, params, setDatasetId]);

  // Hydrate filters from the URL once.
  useEffect(() => {
    if (hydrated.current || !registry) return;
    hydrated.current = true;
    const f: Filters = { ...DEFAULT_FILTERS };
    const g = (k: string) => params.get(k);
    if (g("country")) f.country = g("country")!;
    if (g("tier")) f.tier = g("tier")!;
    if (g("cls")) f.cls = g("cls")!;
    if (g("labeled")) f.labeled = g("labeled") as Filters["labeled"];
    if (g("minScore")) f.minScore = parseFloat(g("minScore")!) || 0;
    setFilters(f);
  }, [registry, params, setFilters]);

  const meta = useAsync(() => (datasetId ? loadMeta(datasetId) : Promise.resolve(null)), [datasetId]);
  const summary = useAsync(() => (datasetId ? loadSummary(datasetId) : Promise.resolve(null)), [datasetId]);
  const pointsFile = meta.data?.id === datasetId ? meta.data?.data.points : undefined;
  const points = useAsync<PointFC>(
    () =>
      datasetId && pointsFile
        ? loadPoints(datasetId, pointsFile)
        : Promise.resolve({ type: "FeatureCollection", features: [] } as PointFC),
    [datasetId, pointsFile],
  );

  // Restore a deep-linked selection once points are loaded. Runs exactly once
  // (guarded by selHydrated, not by `selected`) -- otherwise closing the panel
  // sets selected to null, which would re-trigger this effect while the URL
  // still has the stale ?sel= param (the sync effect below hasn't run yet) and
  // immediately re-select the same point, making the close button a no-op.
  useEffect(() => {
    if (selHydrated.current || !points.data) return;
    selHydrated.current = true;
    setSelReady(true);
    if (!deepLinkSel) return;
    const feat = points.data.features.find((f) => f.properties.id === deepLinkSel);
    if (feat) {
      const [lng, lat] = feat.geometry.coordinates;
      // FarmMap eases to `selected` on change, so this both opens the panel and
      // lands the camera on the point.
      setSelected({ props: feat.properties, lng, lat });
    }
  }, [points.data, deepLinkSel, setSelected]);

  // Sync state → URL (replace, no history spam).
  useEffect(() => {
    if (!datasetId) return;
    // Never rewrite the URL while a deep-linked selection is still pending --
    // doing so drops `?sel=` before it can be resolved against the points file.
    if (deepLinkSel && !selReady) return;
    const next = new URLSearchParams();
    next.set("ds", datasetId);
    if (filters.country !== "all") next.set("country", filters.country);
    if (filters.tier !== "all") next.set("tier", filters.tier);
    if (filters.cls !== "all") next.set("cls", filters.cls);
    if (filters.labeled !== "all") next.set("labeled", filters.labeled);
    if (filters.minScore > 0) next.set("minScore", String(filters.minScore));
    if (selected) next.set("sel", selected.props.id);
    setParams(next, { replace: true });
  }, [datasetId, filters, selected, setParams, deepLinkSel, selReady]);

  // Apply filters.
  const filtered: PointFC = useMemo(() => {
    if (!points.data) return { type: "FeatureCollection", features: [] };
    return {
      type: "FeatureCollection",
      features: points.data.features.filter((f) => matchesFilters(f.properties, filters)),
    };
  }, [points.data, filters]);

  if (registry && registry.datasets.length === 0) {
    return <Centered><p className="text-gray-500">No datasets published yet.</p></Centered>;
  }
  if (meta.error || summary.error || points.error) {
    return (
      <Centered>
        <p className="max-w-md text-center text-sm text-red-600">
          Failed to load dataset: {meta.error || summary.error || points.error}
        </p>
      </Centered>
    );
  }
  if (!meta.data || !summary.data) {
    return <Centered><Spinner label="Loading dataset…" /></Centered>;
  }

  const doDownload = (kind: "csv" | "geojson") => {
    const id = meta.data!.id;
    if (kind === "csv") {
      downloadText(`${id}_filtered.csv`, featuresToCSV(filtered.features, meta.data!.classes), "text/csv");
    } else {
      downloadText(`${id}_filtered.geojson`, featuresToGeoJSON(filtered.features), "application/geo+json");
    }
  };

  return (
    <div className="relative h-full">
      {points.loading && (
        <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-white px-4 py-2 shadow-md">
          <Spinner label={`Loading ${meta.data.n_points.toLocaleString()} sites…`} />
        </div>
      )}

      <FarmMap
        features={filtered}
        classes={meta.data.classes}
        basemap={basemap}
        selected={selected}
        onSelect={setSelected}
        flyTo={flyTo}
      />

      <FiltersPanel
        meta={meta.data}
        summary={summary.data}
        filters={filters}
        setFilter={setFilter}
        resetFilters={resetFilters}
        filteredCount={filtered.features.length}
        totalCount={points.data?.features.length ?? meta.data.n_points}
        basemap={basemap}
        setBasemap={setBasemap}
        datasets={registry?.datasets ?? []}
        datasetId={datasetId!}
        onDatasetChange={(id) => {
          setSelected(null);
          resetFilters();
          setDatasetId(id);
        }}
        onDownloadCSV={() => doDownload("csv")}
        onDownloadGeoJSON={() => doDownload("geojson")}
        fullCsvUrl={
          meta.data.data.full_csv ? dataUrl(`${datasetId}/${meta.data.data.full_csv}`) : null
        }
        geojsonIsSlim={meta.data.data.geojson_is_slim}
        onJump={(c) => setFlyTo(c)}
      />

      <Legend classes={meta.data.classes} />

      {selected && (
        <DetailPanel
          selected={selected}
          classes={meta.data.classes}
          patchImageryHash={meta.data.patch_imagery_hash}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
