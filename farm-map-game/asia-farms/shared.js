"use strict";

window.AsiaFarmsShared = (() => {
  const BASEMAP_CONFIGS = {
    esri: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      options: { attribution: "Tiles &copy; Esri", maxZoom: 18 },
    },
    google: {
      url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
      options: { attribution: "Tiles &copy; Google", maxZoom: 20 },
    },
    google_labels: {
      url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
      options: { attribution: "Tiles &copy; Google", maxZoom: 20 },
    },
    historical: {
      url: "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}",
      options: { attribution: "Tiles &copy; Esri (World Imagery Wayback, 2014-02-20)", maxZoom: 18 },
    },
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
    const pct = Math.round((props.score || 0) * 100);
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
          <a class="ext-link-btn af-pill-btn" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${coords.lat},${coords.lng}" target="_blank" rel="noopener" title="Open Google Street View (if road coverage exists nearby)">🔭 Street View</a>
        </div>`
      : "";

    return `
      <div class="popup">
        <h3><span class="swatch" style="background:${cls.color}"></span> ${escapeHtml(cls.name)}</h3>
        <div class="popup-row"><span class="label">Country:</span> ${escapeHtml(props.country || "-")}</div>
        <div class="popup-row"><span class="label">Confidence:</span> ${pct}% (${escapeHtml(props.tier || "-")})</div>
        <div class="confidence-bar"><div class="confidence-bar-fill" style="width:${pct}%; background:${cls.color}"></div></div>
        ${verified}
        ${original}
        <div class="popup-row"><span class="label">ID:</span> ${escapeHtml(props.id)}</div>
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

  return {
    BASEMAP_CONFIGS,
    VOTES_KEY,
    votes,
    saveVotes,
    escapeHtml,
    voteColor,
    classForIndex,
    popupHTML,
  };
})();
