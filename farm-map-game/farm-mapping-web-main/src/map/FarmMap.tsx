import { useCallback, useEffect, useRef } from "react";
import maplibregl, {
  type ExpressionSpecification,
  type GeoJSONSource,
  type LngLatBoundsLike,
  type MapGeoJSONFeature,
} from "maplibre-gl";
import { baseStyle, setBasemap, type BasemapKind } from "../lib/mapStyle";
import type { ClassDef, PointProps, SelectedPoint } from "../types";

type PointFC = GeoJSON.FeatureCollection<GeoJSON.Point, PointProps>;

interface Props {
  features: PointFC;
  classes: ClassDef[];
  basemap: BasemapKind;
  selected: SelectedPoint | null;
  onSelect: (p: SelectedPoint | null) => void;
  flyTo: [number, number] | null;
}

const EMPTY: PointFC = { type: "FeatureCollection", features: [] };

function classColorExpr(classes: ClassDef[]): ExpressionSpecification {
  const expr: unknown[] = ["match", ["get", "pl"]];
  for (const c of classes) expr.push(c.index, c.color);
  expr.push("#888888"); // fallback
  return expr as ExpressionSpecification;
}

const TIER_OPACITY = [
  "match",
  ["get", "tier"],
  "high",
  0.92,
  "medium",
  0.78,
  "low",
  0.6,
  "very_low",
  0.4,
  0.7,
] as unknown as ExpressionSpecification;

function bbox(fc: PointFC): LngLatBoundsLike | null {
  if (!fc.features.length) return null;
  let minX = 180,
    minY = 90,
    maxX = -180,
    maxY = -90;
  for (const f of fc.features) {
    const [x, y] = f.geometry.coordinates;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [
    [minX, minY],
    [maxX, maxY],
  ];
}

export default function FarmMap({ features, classes, basemap, selected, onSelect, flyTo }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef(false);
  const didFitRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  // Set below; called on style load so a selection that arrived while the map
  // was still initialising is not lost.
  const applySelectionRef = useRef<() => void>(() => {});

  // ---- init once ----
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: baseStyle(basemap),
      center: [10, 25],
      zoom: 1.6,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("load", () => {
      map.addSource("farms", {
        type: "geojson",
        data: EMPTY,
        cluster: true,
        clusterRadius: 50,
        clusterMaxZoom: 11,
      });
      map.addSource("sel", { type: "geojson", data: EMPTY });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "farms",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#26743f",
          "circle-opacity": 0.85,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.5,
          "circle-radius": ["step", ["get", "point_count"], 13, 100, 17, 1000, 22, 10000, 30],
        },
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "farms",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Open Sans Regular"],
          "text-size": 11,
        },
        paint: { "text-color": "#ffffff" },
      });
      map.addLayer({
        id: "points",
        type: "circle",
        source: "farms",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": classColorExpr(classes),
          "circle-opacity": TIER_OPACITY,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 2.5, 8, 5, 14, 8],
          "circle-stroke-color": "#1a1f1c",
          "circle-stroke-width": 0.4,
        },
      });
      // Selected-point highlight ring (drawn on top).
      map.addLayer({
        id: "selected",
        type: "circle",
        source: "sel",
        paint: {
          "circle-radius": 11,
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-color": "#f1c40f",
          "circle-stroke-width": 3,
        },
      });

      readyRef.current = true;
      // Push whatever data arrived before load completed.
      (map.getSource("farms") as GeoJSONSource).setData(featuresRef.current);
      maybeFit();
      // A deep-linked selection can resolve before the style finishes loading,
      // in which case the effect below bailed on !readyRef. Re-apply it here so
      // the highlight and camera are not silently dropped.
      applySelectionRef.current();

      // Interactions
      map.on("click", "clusters", async (e) => {
        const feat = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (!feat) return;
        const clusterId = feat.properties.cluster_id as number;
        const src = map.getSource("farms") as GeoJSONSource;
        const zoom = await src.getClusterExpansionZoom(clusterId);
        map.easeTo({ center: (feat.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
      });
      map.on("click", "points", (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const [lng, lat] = (feat.geometry as GeoJSON.Point).coordinates as [number, number];
        onSelectRef.current({ props: feat.properties as unknown as PointProps, lng, lat });
      });
      for (const id of ["points", "clusters"]) {
        map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      readyRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep a ref to the latest features so the load handler can read them.
  const featuresRef = useRef<PointFC>(features);
  featuresRef.current = features;

  function maybeFit() {
    const map = mapRef.current;
    if (!map || didFitRef.current) return;
    const b = bbox(featuresRef.current);
    if (b) {
      map.fitBounds(b, { padding: 40, maxZoom: 6, duration: 0 });
      didFitRef.current = true;
    }
  }

  // ---- data updates (filtering) ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    (map.getSource("farms") as GeoJSONSource).setData(features);
    maybeFit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [features]);

  // ---- basemap toggle ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    setBasemap(map, basemap);
  }, [basemap]);

  // ---- selected highlight + fly ----
  const applySelection = useCallback(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const src = map.getSource("sel") as GeoJSONSource | undefined;
    if (!src) return;
    if (!selected) {
      src.setData(EMPTY);
      return;
    }
    src.setData({
      type: "FeatureCollection",
      features: [{ type: "Feature", geometry: { type: "Point", coordinates: [selected.lng, selected.lat] }, properties: {} }],
    });
    const z = Math.max(map.getZoom(), 12);
    map.easeTo({ center: [selected.lng, selected.lat], zoom: z, duration: 600 });
  }, [selected]);
  applySelectionRef.current = applySelection;

  useEffect(() => {
    applySelection();
  }, [applySelection]);

  // ---- coordinate search fly ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !flyTo) return;
    map.easeTo({ center: flyTo, zoom: Math.max(map.getZoom(), 13), duration: 800 });
  }, [flyTo]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
