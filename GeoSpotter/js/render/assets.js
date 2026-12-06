// 3D assets: procedural low-poly placeholders + optional .glb overrides.
//
// Every factory returns a "visual" object:
//   { root: THREE.Object3D,           // add this to the scene; origin = ground point
//     highlight: Material[],          // materials recoloured when the player is in range
//     floaters: Object3D[],           // bob up and down
//     spinners: Object3D[] }          // rotate slowly
//
// Sizes are in metres but exaggerated (like most location games) so objects read
// well from the tilted camera.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// --- shared resources --------------------------------------------------------

import { toon } from './toon.js';

const STONE = toon('#dfe7ee');
const WOOD = toon('#8a5a3c');
const SKIN = toon('#ffd8b8');
const WALL = toon('#e8ddd3');
const DOOR = toon('#5d4037');
const TERRACOTTA = toon('#d9825b');
const STEM = toon('#4e9a3a');
const FREED_HEART = toon('#ff6f91', { emissive: '#5a0a22' });
// Snow stays white in the toon shadows (emissive lift); ice is a clear light blue.
const SNOW = toon('#ffffff', { emissive: '#7d8c99' });
const ICE = toon('#b4e2f7', { emissive: '#2e5f78', transparent: true, opacity: 0.95 });
/** Snow and ice parts start hidden; ThreeLayer shows them in winter (visual.snowParts). */
const snowy = (mesh) => ((mesh.visible = false), mesh);

// Soft round "blob" shadow, drawn once to a canvas and shared by everything.
const shadowTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
// Ground decals ignore depth (no clipping into the relief) and sit on layer 1, which
// ThreeLayer draws before everything else, so models always cover them.
const DECAL_LAYER = 1;
const SHADOW_MAT = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, depthTest: false });
const SHADOW_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

function blobShadow(size) {
  const m = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
  m.scale.set(size, 1, size);
  m.position.y = 0.05;
  m.layers.set(DECAL_LAYER);
  return m;
}

const geo = {
  pedestal: new THREE.CylinderGeometry(2.2, 2.6, 0.8, 16).translate(0, 0.4, 0),
  trunk: new THREE.CylinderGeometry(0.35, 0.55, 3, 7).translate(0, 1.5, 0),
  leaves: new THREE.IcosahedronGeometry(2.3, 0),
  basin: new THREE.CylinderGeometry(2.6, 2.8, 1, 20).translate(0, 0.5, 0),
  waterDisc: new THREE.CircleGeometry(2.2, 20).rotateX(-Math.PI / 2).translate(0, 0.95, 0),
  column: new THREE.CylinderGeometry(0.35, 0.45, 2.4, 10).translate(0, 2, 0),
  drop: new THREE.SphereGeometry(1, 16, 12).scale(1, 1.3, 1),
  ring: new THREE.RingGeometry(3.0, 3.5, 40).rotateX(-Math.PI / 2).translate(0, 0.08, 0),
};

// --- animal-themed geometry ---

const heartShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.2, -0.75, -1.2, -0.25, -1.2, 0.35);
  s.bezierCurveTo(-1.2, 0.95, -0.45, 1.15, 0, 0.6);
  s.bezierCurveTo(0.45, 1.15, 1.2, 0.95, 1.2, 0.35);
  s.bezierCurveTo(1.2, -0.25, 0.2, -0.75, 0, -1);
  return s;
})();
geo.heart = new THREE.ExtrudeGeometry(heartShape, {
  depth: 0.5,
  bevelEnabled: true,
  bevelThickness: 0.2,
  bevelSize: 0.15,
  bevelSegments: 2,
  curveSegments: 10,
})
  .center()
  .scale(1.4, 1.4, 1.4);

// Cage: bars + top ring + roof merged into one mesh (one draw call).
geo.cage = (() => {
  const parts = [];
  const bars = 12;
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2;
    parts.push(new THREE.CylinderGeometry(0.1, 0.1, 4.4, 5).translate(Math.cos(a) * 2.1, 2.9, Math.sin(a) * 2.1));
  }
  parts.push(new THREE.TorusGeometry(2.1, 0.14, 6, 28).rotateX(Math.PI / 2).translate(0, 5.1, 0));
  parts.push(new THREE.ConeGeometry(2.6, 1.3, 16).translate(0, 5.8, 0));
  return mergeGeometries(parts);
})();

// A generic low-poly animal: oval body, head, two ears.
geo.creature = mergeGeometries([
  new THREE.SphereGeometry(1, 12, 9).scale(1.25, 0.85, 0.85).translate(0, 1.7, 0),
  new THREE.SphereGeometry(0.62, 12, 9).translate(1.05, 2.45, 0),
  new THREE.ConeGeometry(0.22, 0.5, 6).translate(0.85, 3.1, 0.3),
  new THREE.ConeGeometry(0.22, 0.5, 6).translate(0.85, 3.1, -0.3),
  new THREE.CylinderGeometry(0.18, 0.18, 0.9, 6).translate(0.6, 0.9, 0.4),
  new THREE.CylinderGeometry(0.18, 0.18, 0.9, 6).translate(-0.6, 0.9, -0.4),
]);

geo.barnBody = new THREE.BoxGeometry(4.2, 3, 3.2).translate(0, 1.9, 0);
geo.barnRoof = (() => {
  const s = new THREE.Shape();
  s.moveTo(-2.5, 0);
  s.lineTo(2.5, 0);
  s.lineTo(0, 1.9);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }).translate(0, 3.4, -1.8);
})();
geo.barnDoor = new THREE.BoxGeometry(1.2, 1.9, 0.1).translate(0, 1.35, 1.62);

// --- nature geometry ---
geo.pineTiers = mergeGeometries([
  new THREE.ConeGeometry(2.4, 3.2, 8).translate(0, 3.4, 0),
  new THREE.ConeGeometry(1.9, 2.8, 8).translate(0, 5.0, 0),
  new THREE.ConeGeometry(1.3, 2.4, 8).translate(0, 6.5, 0),
]);
geo.pineTrunk = new THREE.CylinderGeometry(0.3, 0.45, 2.2, 7).translate(0, 1.1, 0);
geo.pondWater = new THREE.CircleGeometry(2.9, 24).rotateX(-Math.PI / 2).translate(0, 0.12, 0);
geo.pondIce = new THREE.CircleGeometry(2.95, 24).rotateX(-Math.PI / 2).translate(0, 0.2, 0);
geo.snowCap = new THREE.SphereGeometry(1.75, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1);
geo.pineSnow = mergeGeometries([
  new THREE.ConeGeometry(1.32, 1.5, 8).translate(0, 4.25, 0),
  new THREE.ConeGeometry(1.05, 1.3, 8).translate(0, 5.75, 0),
  new THREE.ConeGeometry(0.72, 1.15, 8).translate(0, 7.15, 0),
]);
geo.reeds = mergeGeometries(
  [[-2.2, 0.8, 2.8], [-1.6, 1.4, 3.4], [2.0, -1.2, 2.6], [2.5, -0.4, 3.1], [-0.4, -2.4, 2.4]].map(([x, z, h]) =>
    new THREE.CylinderGeometry(0.07, 0.1, h, 5).translate(x, h / 2, z)
  )
);
geo.lilyPad = new THREE.CircleGeometry(0.7, 12, 0.3, Math.PI * 1.8).rotateX(-Math.PI / 2).translate(0.6, 0.18, 0.5);
geo.peak = new THREE.ConeGeometry(2.7, 4.8, 5).translate(0, 2.4, 0);
geo.peakSnow = new THREE.ConeGeometry(1.05, 1.9, 5).translate(0, 3.95, 0);

geo.pot = new THREE.CylinderGeometry(1.3, 0.95, 1.5, 14).translate(0, 1.55, 0);
geo.stem = new THREE.CylinderGeometry(0.13, 0.16, 2.4, 6).translate(0, 3.3, 0);
geo.leaf = new THREE.SphereGeometry(1, 12, 8).scale(1.25, 0.22, 0.65);

// --- procedural POI assets ----------------------------------------------------

function base(kindColor) {
  const root = new THREE.Group();
  root.add(blobShadow(7));
  const ringMat = new THREE.MeshBasicMaterial({ color: kindColor, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false });
  const ring = new THREE.Mesh(geo.ring, ringMat);
  ring.layers.set(DECAL_LAYER);
  root.add(ring);
  return { root, ring, ringMat };
}

const BUILDERS = {
  tree(color) {
    const v = base(color);
    const mat = toon(color);
    const trunk = new THREE.Mesh(geo.trunk, WOOD);
    const crown = new THREE.Group();
    [
      [0, 4.2, 0, 1.0],
      [0.9, 5.6, 0.3, 0.75],
      [-0.7, 6.4, -0.2, 0.6],
    ].forEach(([x, y, z, s]) => {
      const blob = new THREE.Mesh(geo.leaves, mat);
      blob.position.set(x, y, z);
      blob.scale.setScalar(s);
      crown.add(blob);
    });
    const snowParts = [
      [0, 5.7, 0, 1.0],
      [0.9, 6.75, 0.3, 0.75],
      [-0.7, 7.35, -0.2, 0.6],
    ].map(([x, y, z, k]) => {
      const cap = snowy(new THREE.Mesh(geo.snowCap, SNOW));
      cap.position.set(x, y, z);
      cap.scale.set(k, k, k);
      crown.add(cap);
      return cap;
    });
    v.root.add(trunk, crown);
    return { ...v, highlight: [mat], floaters: [], spinners: [crown], snowParts };
  },

  fountain(color) {
    const v = base(color);
    const mat = toon(color);
    const water = toon(color, { transparent: true, opacity: 0.85 });
    const drop = new THREE.Mesh(geo.drop, mat);
    drop.position.y = 5;
    v.root.add(new THREE.Mesh(geo.basin, STONE), new THREE.Mesh(geo.waterDisc, water), new THREE.Mesh(geo.column, STONE), drop);
    return { ...v, highlight: [mat, water], floaters: [drop], spinners: [] };
  },

  // --- nature ---

  /** Forest: a stacked conifer. */
  pine(color) {
    const v = base(color);
    const mat = toon(color);
    const tree = new THREE.Group();
    tree.add(new THREE.Mesh(geo.pineTrunk, WOOD), new THREE.Mesh(geo.pineTiers, mat));
    const snow = snowy(new THREE.Mesh(geo.pineSnow, SNOW));
    tree.add(snow);
    v.root.add(tree);
    return { ...v, highlight: [mat], floaters: [], spinners: [], snowParts: [snow] };
  },

  /** Natural water: a pond with reeds, plus a floating drop so it reads from afar. */
  pond(color) {
    const v = base(color);
    const water = toon(color, { transparent: true, opacity: 0.9 });
    const drop = new THREE.Mesh(geo.drop, water);
    drop.position.y = 5;
    const ice = snowy(new THREE.Mesh(geo.pondIce, ICE));
    v.root.add(new THREE.Mesh(geo.pondWater, water), ice, new THREE.Mesh(geo.reeds, STEM), new THREE.Mesh(geo.lilyPad, STEM), drop);
    return { ...v, highlight: [water], floaters: [drop], spinners: [], snowParts: [ice] };
  },

  /** Wild places (peaks, caves, beaches, old trees, viewpoints): a little mountain. */
  peak(color) {
    const v = base(color);
    const mat = toon(color);
    v.root.add(new THREE.Mesh(geo.peak, mat), new THREE.Mesh(geo.peakSnow, STONE));
    return { ...v, highlight: [mat], floaters: [], spinners: [] };
  },

  // --- animal theme ---

  /** Captivity: an animal behind bars. Liberated = bars gone, heart floating above. */
  cage(color) {
    const v = base(color);
    const barsMat = toon(color);
    const animalMat = toon('#c9a27e');
    const bars = new THREE.Mesh(geo.cage, barsMat);
    const animal = new THREE.Mesh(geo.creature, animalMat);
    const heart = new THREE.Mesh(geo.heart, FREED_HEART);
    heart.position.y = 6;
    heart.visible = false;
    v.root.add(new THREE.Mesh(geo.pedestal, STONE), animal, bars, heart);
    return {
      ...v,
      highlight: [barsMat],
      floaters: [heart],
      spinners: [heart],
      onSpent(spent) {
        bars.visible = !spent;
        heart.visible = spent;
        animal.position.y = spent ? 0.6 : 0; // free animals stand a little taller
      },
    };
  },

  /** Exploitation: a barn/shed. After bearing witness a small heart hovers over it. */
  barn(color) {
    const v = base(color);
    const roofMat = toon(color);
    const heart = new THREE.Mesh(geo.heart, FREED_HEART);
    heart.position.y = 7.4;
    heart.scale.setScalar(0.7);
    heart.visible = false;
    v.root.add(new THREE.Mesh(geo.barnBody, WALL), new THREE.Mesh(geo.barnRoof, roofMat), new THREE.Mesh(geo.barnDoor, DOOR), heart);
    return {
      ...v,
      highlight: [roofMat],
      floaters: [heart],
      spinners: [heart],
      onSpent(spent) {
        heart.visible = spent;
      },
    };
  },

  /** Sanctuary: a big floating heart. */
  heart(color) {
    const v = base(color);
    const mat = toon(color);
    const heart = new THREE.Mesh(geo.heart, mat);
    heart.position.y = 5.5;
    v.root.add(new THREE.Mesh(geo.pedestal, STONE), heart);
    return { ...v, highlight: [mat], floaters: [heart], spinners: [heart] };
  },

  /** Vegan food: a sprout in a pot. */
  sprout(color) {
    const v = base(color);
    const mat = toon(color);
    const leaves = new THREE.Group();
    const left = new THREE.Mesh(geo.leaf, mat);
    left.position.set(-1.05, 4.7, 0);
    left.rotation.z = 0.45;
    const right = new THREE.Mesh(geo.leaf, mat);
    right.position.set(1.05, 4.7, 0);
    right.rotation.z = -0.45;
    leaves.add(left, right);
    v.root.add(new THREE.Mesh(geo.pedestal, STONE), new THREE.Mesh(geo.pot, TERRACOTTA), new THREE.Mesh(geo.stem, STEM), leaves);
    return { ...v, highlight: [mat], floaters: [], spinners: [leaves] };
  },
};

// --- .glb support ---------------------------------------------------------------

const gltfCache = new Map(); // url -> Promise<THREE.Object3D | null>
const loader = new GLTFLoader();

/** Load (once) every .glb referenced in the config. Failures fall back to procedural. */
export async function preloadModels(urls) {
  await Promise.all(
    [...new Set(urls.filter(Boolean))].map((url) => {
      if (!gltfCache.has(url)) {
        gltfCache.set(
          url,
          loader
            .loadAsync(url)
            .then((g) => g.scene)
            .catch((err) => {
              console.warn(`[assets] couldn't load ${url}, using the procedural asset`, err);
              return null;
            })
        );
      }
      return gltfCache.get(url);
    })
  );
}

/**
 * Clone a preloaded glTF. Materials are cloned per instance so each POI can be
 * recoloured on its own. Meshes whose material name contains "highlight" are the
 * ones recoloured; if there are none, every material is.
 */
async function glbVisual(url, color, scale) {
  const source = await gltfCache.get(url);
  if (!source) return null;
  const v = base(color);
  const model = source.clone(true);
  model.scale.multiplyScalar(scale);
  const all = [];
  const named = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    for (const m of [].concat(o.material)) {
      all.push(m);
      if (/highlight/i.test(m.name)) named.push(m);
    }
  });
  v.root.add(model);
  return { ...v, highlight: named.length ? named : all, floaters: [], spinners: [] };
}

// --- landmark beacon: a tall beam of light over rescue places, visible from far away ---

const beamTexture = (() => {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 128, 0, 0); // canvas bottom = the beam's foot
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const GEO_BEAM = new THREE.CylinderGeometry(0.9, 1.6, 26, 16, 1, true).translate(0, 13, 0);
const GEO_AURA = new THREE.RingGeometry(4.2, 5.4, 48).rotateX(-Math.PI / 2).translate(0, 0.09, 0);

/** A beacon (beam + ground aura) for a landmark. Its brightness follows the "rescue waiting" state. */
function addBeacon(v, color) {
  const beamMat = new THREE.MeshBasicMaterial({ color, map: beamTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(GEO_BEAM, beamMat);
  beam.renderOrder = 4;
  const auraMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false });
  const aura = new THREE.Mesh(GEO_AURA, auraMat);
  aura.layers.set(DECAL_LAYER);
  v.root.add(beam, aura);
  v.beacon = { beam, beamMat, aura, auraMat, level: 1 };
  v.extraMaterials = [...(v.extraMaterials || []), beamMat, auraMat];
}

/** Create the visual for a POI kind (see CONFIG.POI_KINDS). */
export async function createPoiVisual(kindCfg, worldScale = 1) {
  const scale = (kindCfg.scale ?? 1) * worldScale;
  let v = kindCfg.model ? await glbVisual(kindCfg.model, kindCfg.color, scale) : null;
  if (!v) {
    v = (BUILDERS[kindCfg.asset] || BUILDERS.tree)(kindCfg.color);
    v.root.scale.multiplyScalar(scale);
  }
  if (kindCfg.landmark) addBeacon(v, kindCfg.color);
  // Remember the original colours so we can revert after a highlight.
  const grey = new THREE.Color('#b0b6ba');
  for (const m of v.highlight) {
    m.userData.baseColor = m.color.clone();
    m.userData.spentColor = m.color.clone().lerp(grey, 0.6); // washed out once used
    m.userData.baseEmissive = m.emissive ? m.emissive.clone() : null;
  }
  v.ringMat.userData.baseColor = v.ringMat.color.clone();
  v.state = { near: false, spent: false };
  return v;
}

/**
 * Apply a POI's visual state.
 *   near    – player in range: highlight materials take the "near" colour (always wins)
 *   spent   – liberated: washed-out colours + the asset's own onSpent()
 *   visited – stops: 1 right after a visit → 0 when ready again; the colour fades from
 *             COLORS.POI_VISITED back to the place's own colour (Pokéstop-style)
 */
export function setVisualState(visual, { near, spent, visited = 0 }, colors) {
  visual.state = { near, spent, visited };
  const v = Math.min(1, Math.max(0, visited));
  for (const m of visual.highlight) {
    if (near) m.color.copy(colors.near);
    else if (spent) m.color.copy(m.userData.spentColor);
    else m.color.copy(m.userData.baseColor).lerp(colors.visited, v * 0.9);
    if (m.emissive) m.emissive.copy(near ? colors.nearEmissive : m.userData.baseEmissive);
  }
  const ring = visual.ringMat;
  if (near) ring.color.copy(colors.near);
  else if (spent) ring.color.copy(colors.done);
  else ring.color.copy(ring.userData.baseColor).lerp(colors.visited, v);
  visual.onSpent?.(spent);
}

export function disposeVisual(visual) {
  // Geometries and textures are shared; only per-instance materials need disposing.
  for (const m of visual.highlight) m.dispose();
  visual.ringMat.dispose();
  for (const m of visual.extraMaterials || []) m.dispose();
}

// --- player avatar ---------------------------------------------------------------

/** Procedural avatar: capsule body, head, cap whose visor points "forward" (−Z = heading). */
export async function createAvatar(playerCfg, worldScale = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // bobs while walking
  root.add(blobShadow(4.5), body);

  if (playerCfg.model) {
    await preloadModels([playerCfg.model]);
    const src = await gltfCache.get(playerCfg.model);
    if (src) {
      const model = src.clone(true);
      body.add(model);
      root.scale.setScalar((playerCfg.scale ?? 1) * worldScale);
      return { root, body };
    }
  }

  const s = (playerCfg.scale ?? 1) * worldScale;
  const bodyMat = toon(playerCfg.bodyColor);
  const accent = toon(playerCfg.accentColor);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 1.5, 4, 12), bodyMat);
  torso.position.y = 1.7;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 14), SKIN);
  head.position.y = 3.55;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), bodyMat);
  cap.position.y = 3.65;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.9), accent);
  visor.position.set(0, 3.68, -0.95);
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.5), accent);
  backpack.position.set(0, 2.0, 0.85);
  body.add(torso, head, cap, visor, backpack);

  // Flat arrow on the ground pointing the way you face.
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, -3.6);
  arrowShape.lineTo(1.1, -2.2);
  arrowShape.lineTo(-1.1, -2.2);
  arrowShape.closePath();
  const arrow = new THREE.Mesh(
    new THREE.ShapeGeometry(arrowShape).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })
  );
  arrow.position.y = 0.1;
  root.add(arrow);

  root.scale.setScalar(s);
  return { root, body };
}

// --- trail marker ------------------------------------------------------------------

const SIGN_BOARD = toon('#ffcf33', { emissive: '#6b4a00' });
const SIGN_BOARD_2 = toon('#5ccf6e');
const GEO_POST = new THREE.CylinderGeometry(0.2, 0.26, 4.6, 7).translate(0, 2.3, 0);
const GEO_BOARD = new THREE.BoxGeometry(2.6, 0.7, 0.18);
const GEO_BOARD_TIP = new THREE.ConeGeometry(0.5, 0.6, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.26);

/** A little wooden signpost (one pops up for every km walked). Shared materials: nothing to dispose. */
export function createSignpost(worldScale = 1) {
  const root = new THREE.Group();
  root.add(blobShadow(3), new THREE.Mesh(GEO_POST, WOOD));
  for (const [y, rot, mat] of [[4.0, 0.25, SIGN_BOARD], [3.1, -2.6, SIGN_BOARD_2]]) {
    const arm = new THREE.Group();
    const board = new THREE.Mesh(GEO_BOARD, mat);
    board.position.x = 1.1;
    const tip = new THREE.Mesh(GEO_BOARD_TIP, mat);
    tip.position.x = 2.65;
    arm.add(board, tip);
    arm.position.y = y;
    arm.rotation.y = rot;
    root.add(arm);
  }
  root.scale.setScalar(worldScale);
  return root;
}
