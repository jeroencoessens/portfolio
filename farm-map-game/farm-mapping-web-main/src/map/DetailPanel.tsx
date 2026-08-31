import { useState } from "react";
import type { ClassDef, SelectedPoint } from "../types";
import { fixed, googleMapsLink, pct, TIER_COLOR, TIER_LABEL } from "../lib/format";
import { patchPreviewUrl } from "../lib/api";
import MiniSatellite from "./MiniSatellite";

/** True-color preview of the actual patch array the model scored. Hides
 * itself on load failure or when the release has no tracked imagery hash --
 * not every point/release has a cached preview. */
function PatchPreview({ id, imageryHash }: { id: string; imageryHash?: string | null }) {
  const [failed, setFailed] = useState(false);
  if (failed || !imageryHash) return null;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-wide text-gray-500">Model input patch</span>
        <span className="text-[11px] text-gray-400">what the model actually saw</span>
      </div>
      <img
        src={patchPreviewUrl(id, imageryHash)}
        alt="Sentinel-2 patch fed to the model"
        onError={() => setFailed(true)}
        className="h-40 w-full rounded-lg border border-gray-200 bg-gray-100 object-cover"
        style={{ imageRendering: "pixelated" }}
      />
      <div className="mt-1 text-xs text-gray-400">
        Sentinel-2 true color, 10 m/px · exact array the model was trained/scored on
      </div>
    </div>
  );
}

interface Props {
  selected: SelectedPoint;
  classes: ClassDef[];
  patchImageryHash?: string | null;
  onClose: () => void;
}

const classOf = (classes: ClassDef[], i: number | null) =>
  i == null ? null : classes.find((c) => c.index === i) ?? null;

/** Normalise probs into a per-class array (handles MapLibre stringifying arrays). */
function deriveProbs(props: SelectedPoint["props"], classes: ClassDef[]): number[] | null {
  let probs = props.probs as number[] | string | undefined;
  if (typeof probs === "string") {
    try {
      probs = JSON.parse(probs);
    } catch {
      probs = undefined;
    }
  }
  if (Array.isArray(probs) && probs.length) return probs as number[];
  // Binary fallback: derive both classes from the single max-class score.
  if (classes.length === 2 && props.score != null && (props.pl === 0 || props.pl === 1)) {
    return props.pl === 1 ? [1 - props.score, props.score] : [props.score, 1 - props.score];
  }
  return null;
}

export default function DetailPanel({ selected, classes, patchImageryHash, onClose }: Props) {
  const { props, lat, lng } = selected;
  const [copied, setCopied] = useState(false);
  const predClass = classOf(classes, props.pl);
  const trueClass = classOf(classes, props.truth);
  const probs = deriveProbs(props, classes);
  const correct = props.truth != null ? props.truth === props.pl : null;

  const copyLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("sel", props.id);
    await navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="scrollbar-thin pointer-events-auto absolute right-0 top-0 z-10 flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-gray-200 bg-white shadow-xl sm:w-96">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-gray-100 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: predClass?.color ?? "#888" }} />
            <h2 className="text-lg font-semibold text-ink">{predClass?.name ?? `Class ${props.pl}`}</h2>
          </div>
          <p className="mt-0.5 break-all font-mono text-xs text-gray-500">{props.id}</p>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div className="space-y-4 p-4">
        {/* Confidence */}
        <div className="rounded-lg bg-gray-50 p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wide text-gray-500">Model confidence</span>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-semibold text-white"
              style={{ background: TIER_COLOR[props.tier] ?? "#777" }}
            >
              {TIER_LABEL[props.tier] ?? props.tier}
            </span>
          </div>
          <div className="mt-1 text-3xl font-bold text-ink">{pct(props.score, 1)}</div>
        </div>

        {/* Per-class probabilities */}
        {probs && (
          <div>
            <div className="mb-1 text-xs uppercase tracking-wide text-gray-500">Class probabilities</div>
            <div className="space-y-1.5">
              {classes.map((c) => {
                const v = probs[c.index] ?? 0;
                return (
                  <div key={c.index} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 truncate text-xs text-gray-600">{c.name}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded bg-gray-100">
                      <div className="h-full rounded" style={{ width: `${Math.round(v * 100)}%`, background: c.color }} />
                    </div>
                    <span className="w-10 shrink-0 text-right text-xs tabular-nums text-gray-500">
                      {pct(v, 0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Ground truth */}
        <div className="rounded-lg border border-gray-100 p-3 text-sm">
          {props.truth == null ? (
            <p className="text-gray-500">
              <span className="font-medium text-gray-700">No ground-truth label.</span> This is an
              unverified model prediction.
            </p>
          ) : (
            <p className="text-gray-700">
              Ground truth: <span className="font-semibold">{trueClass?.name ?? props.truth}</span>{" "}
              {correct ? (
                <span className="font-semibold text-brand-600">✓ correct</span>
              ) : (
                <span className="font-semibold text-red-600">✗ misclassified</span>
              )}
              {props.split && props.split !== "unknown" && (
                <span className="ml-1 text-xs text-gray-400">({props.split} split)</span>
              )}
            </p>
          )}
          {(props.final_label || props.original_label) && (
            <dl className="mt-2 grid grid-cols-[auto,1fr] gap-x-3 gap-y-0.5 border-t border-gray-100 pt-2 text-xs">
              {props.final_label && (
                <>
                  <dt className="text-gray-500">Final label</dt>
                  <dd className="text-right font-medium text-gray-700">{props.final_label}</dd>
                </>
              )}
              {props.original_label && (
                <>
                  <dt className="text-gray-500">Original label</dt>
                  <dd className="text-right text-gray-600">{props.original_label}</dd>
                </>
              )}
            </dl>
          )}
        </div>

        {/* Model input patch -- the literal array the model was scored on */}
        <PatchPreview id={props.id} imageryHash={patchImageryHash} />

        {/* Satellite preview */}
        <div>
          <div className="mb-1 text-xs uppercase tracking-wide text-gray-500">Current basemap (for comparison)</div>
          <MiniSatellite lng={lng} lat={lat} />
          <div className="mt-1 text-xs text-gray-400">
            {lat.toFixed(5)}, {lng.toFixed(5)} · {props.country}
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href={googleMapsLink(lat, lng)}
            target="_blank"
            rel="noreferrer"
            className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
            </svg>
            Open in Google Maps (satellite)
          </a>
          <button
            onClick={copyLink}
            className="col-span-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {copied ? "Link copied ✓" : "Copy link to this site"}
          </button>
        </div>

        {/* Raw meta */}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-gray-100 pt-3 text-xs text-gray-500">
          <dt>Score</dt>
          <dd className="text-right tabular-nums text-gray-700">{fixed(props.score, 4)}</dd>
          <dt>Source</dt>
          <dd className="text-right text-gray-700">{props.source}</dd>
          <dt>Country</dt>
          <dd className="text-right text-gray-700">{props.country}</dd>
        </dl>
      </div>
    </div>
  );
}
