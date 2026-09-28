"use strict";

// Shared config + helpers for Asia Farms (single MapLibre app: flat + globe).
window.AsiaFarmsShared = (() => {
  const BASEMAP_CONFIGS = {
    esri: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution: "Tiles &copy; Esri",
      maxZoom: 18,
    },
    google: {
      // Hybrid imagery + place labels (default basemap).
      url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
      attribution: "Tiles &copy; Google",
      maxZoom: 20,
    },
    historical: {
      url: "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}",
      attribution: "Tiles &copy; Esri (World Imagery Wayback, 2014-02-20)",
      maxZoom: 18,
    },
  };

  // Default region when the user starts checking without selecting a place/country.
  // TWEAK THESE to change the fallback check area.
  const DEFAULT_CHECK_REGION = {
    label: "Jakarta area",
    center: { lat: -6.2, lng: 106.8 },
    radiusKm: 80,
  };

  const VOTES_KEY = "asiaFarmsVotes";
  const votes = JSON.parse(localStorage.getItem(VOTES_KEY) || "{}");

  function saveVotes() {
    localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function voteColor(vote) {
    if (vote === "yes") return "#16a34a";
    if (vote === "no") return "#ef4444";
    return "#1e293b";
  }

  function classForIndex(classes, index) {
    return classes.find((c) => c.index === index) || { name: "Unknown", color: "#95a5a6" };
  }

  function popupHTML(props, classes, coords) {
    const cls = classForIndex(classes, props.pl);
    const pct = props.score != null ? Math.round(props.score * 100) : null;
    const tier = props.tier ? ` (${escapeHtml(props.tier)})` : "";
    const confidenceHtml = pct != null
      ? `<div class="popup-row"><span class="label">Confidence:</span> ${pct}%${tier}</div>
        <div class="confidence-bar"><div class="confidence-bar-fill" style="width:${pct}%; background:${cls.color}"></div></div>`
      : "";
    //${confidenceHtml}
    const verified = props.final_label
      ? `<div class="popup-row"><span class="label">Verified label:</span> ${escapeHtml(props.final_label)}</div>`
      : "";
    const original = props.original_label
      ? `<div class="popup-row"><span class="label">Source note:</span> ${escapeHtml(props.original_label)}</div>`
      : "";
    const vote = votes[props.id];

    const extLinks = coords
      ? `<div class="external-links">
          <a class="ext-link-btn af-pill-btn" href="https://www.google.com/maps/@${coords.lat},${coords.lng},17z" target="_blank" rel="noopener" title="Open location in Google Maps satellite view">📍 Google Maps</a>
        </div>`
      : "";

    return `
      <div class="popup">
        <h3><span class="swatch" style="background:${cls.color}"></span> ${escapeHtml(cls.name)}</h3>
        <div class="popup-row"><span class="label">Country:</span> ${escapeHtml(props.country || "-")}</div>
        
        ${verified}
        ${original}
        <!--<div class="popup-row"><span class="label">ID:</span> ${escapeHtml(props.id)}</div>-->
        <div class="vote-question">Is this really a farm?</div>
        <div class="popup-actions">
          <button class="vote-btn af-pill-btn vote-yes ${vote === "yes" ? "active" : ""}" data-vote="yes">Yes</button>
          <button class="vote-btn af-pill-btn vote-no ${vote === "no" ? "active" : ""}" data-vote="no">No</button>
        </div>
        <button class="zoom-btn af-pill-btn">Zoom in</button>
        ${extLinks}
      </div>
    `;
  }

  /** Approximate bbox from center + radius (km). Good enough for farm filtering. */
  function bboxFromCenterRadiusKm(lat, lng, radiusKm) {
    const dLat = radiusKm / 111.32;
    const dLng = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
    return {
      west: lng - dLng,
      south: lat - dLat,
      east: lng + dLng,
      north: lat + dLat,
    };
  }

  function pointInBbox(lng, lat, bbox) {
    return lng >= bbox.west && lng <= bbox.east && lat >= bbox.south && lat <= bbox.north;
  }

  function defaultCheckRegion() {
    const { center, radiusKm, label } = DEFAULT_CHECK_REGION;
    return {
      type: "radius",
      label,
      center,
      radiusKm,
      bbox: bboxFromCenterRadiusKm(center.lat, center.lng, radiusKm),
    };
  }

  return {
    BASEMAP_CONFIGS,
    DEFAULT_CHECK_REGION,
    VOTES_KEY,
    votes,
    saveVotes,
    escapeHtml,
    voteColor,
    classForIndex,
    popupHTML,
    bboxFromCenterRadiusKm,
    pointInBbox,
    defaultCheckRegion,
  };
})();
