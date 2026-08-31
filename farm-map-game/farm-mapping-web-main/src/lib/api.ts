import type { Registry, Meta, Summary, PointProps } from "../types";

// Vite serves public/ at BASE_URL; data lives under public/data/.
const BASE = import.meta.env.BASE_URL;

export const dataUrl = (path: string) => `${BASE}data/${path}`;

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  return (await res.json()) as T;
}

export const loadRegistry = () => getJSON<Registry>(dataUrl("registry.json"));
export const loadMeta = (id: string) => getJSON<Meta>(dataUrl(`${id}/meta.json`));
export const loadSummary = (id: string) => getJSON<Summary>(dataUrl(`${id}/summary.json`));

export const configUrl = (id: string) => dataUrl(`${id}/config.yaml`);

// The exact training config.yaml archived for this run (training/run_pipeline.py
// snapshots it into the run directory at launch time -- this is the literal file
// used, not a live copy of whatever's in configs/ now). Not every release has one
// on record; resolves to null on a 404 rather than throwing, since its absence is
// expected for some releases, not an error.
export async function loadConfigText(id: string): Promise<string | null> {
  const res = await fetch(configUrl(id));
  if (!res.ok) return null;
  return res.text();
}

export const loadPoints = (id: string, file: string) =>
  getJSON<GeoJSON.FeatureCollection<GeoJSON.Point, PointProps>>(dataUrl(`${id}/${file}`));

// Shared cache of true-color previews of the actual Sentinel-2 patch each
// point's candidate_id was scored on (point.id == candidate_id), keyed by
// (id, imagery_config_hash) and shared across releases since most re-use the
// same underlying patch store. The hash is part of the filename -- not just
// the id -- so that if a run's imagery config ever changes, old previews
// 404 instead of silently rendering the wrong (stale) patch for the new
// config. Coverage isn't guaranteed; callers must handle a 404.
export const patchPreviewUrl = (pointId: string, imageryHash: string) =>
  dataUrl(`_patches/${pointId}_${imageryHash}.jpg`);
