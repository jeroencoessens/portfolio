// The photo game (the Observe action), full screen, with the animal's real 3D model
// (render/viewfinder.js). The flow around it (rewards, sticker book) is js/app/photo.js.
// No AI and no device camera: what you meet comes from the seeded spawn.
//
// Easy to start: a focus ring breathes around the animal and slows as it passes the dashed
// target ring (the animal's outline). Tap ANYWHERE when the rings meet: they glow green, gold at
// the very centre. How close they were decides the shot: Clear, Sharp or Perfect (CONFIG.SNAP.TIERS;
// our words for Nice/Great/Excellent). Misses are just blurry. The tap counts what you SAW when
// your finger came down (CONFIG.SNAP.RING.GRACE_S), not when it lifted, so it feels fair.
//
// Depth to discover (CONFIG.SNAP.BONUSES), like curveballs and throw distance:
//   • Moment    – now and then it strikes a pose (stands tall, sparkles). Snap then.
//   • Close-up  – pinch / drag up / scroll to get closer. Closeness makes it nervous.
//   • Good light – drag sideways to walk around it (the camera orbits; the animal stays put). The
//                  sun in the sky is the real sun: with it behind you, the animal is lit (the sun
//                  icon lights up). Walking around it fast makes it nervous.
// Nervousness (0…1) rises while you're close, while you orbit fast and with every blurry shot, and
// settles while you hold back. It decides, with the shot, the film, a berry and your buddy, how
// likely the animal is to startle as the shutter clicks: "Startled!", the shot is blurred and lost
// (film used, nothing recorded), and you try again. The animal never runs off: it keeps the heading
// it opened with. Every Snap uses one film.
// Its look (core/skins.js) arrives with it: the seeded skin's tint, or this player's shiny (with a
// sparkle in the scene); the reveal card names it.
// Tips appear one at a time as you play more, so new players only see "tap when the rings meet".
//
// Plants, trees and fungi are a different, calm mode (CONFIG.SNAP.PLANT): focus brackets pull in
// and out slowly instead of a breathing ring; any tap is at least a Clear shot; no nervousness,
// moments, startles or berries. Only the timing (tier) and the light (walk around it) count.
//
// Built to be played thousands of times: every async step checks it still belongs to the open
// session (leaving mid-shot can't resolve the next one) and a double tap never burns two films.
//
// The rules (ring, tiers, bonuses, nervousness, escapes) are pure functions in core/photo.js;
// this file runs the screen: input, timing, the scene and the words.

import { bonusesFor, escapeChance, nervousnessStep, orbitMoving, ringFor, ringScale, shotTier } from '../core/photo.js';
import { groupLabel, groupNoun, isStill } from '../core/groups.js';
import { smoothingFactor } from '../core/geo.js';
import { svgIcon } from '../data/icons.js';
import { esc } from './format.js';
import { closeDock } from './close-dock.js';
import { buzz } from './bubbles.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = ([a, b]) => a + Math.random() * (b - a);
const TAP_MOVE_PX = 12; // a press that moves less than this is a tap (= Snap)
const TAP_MAX_MS = 600; // …and is shorter than this
const HINT_MS = 4800; // tips fade after this long (out-of-film stays)
const DRAG_DEG_PER_PX = 0.4; // sideways drag → degrees of orbit around the animal
const ORBIT_SMOOTH = 6; // how fast the measured orbit speed follows the drag (per second)
const STARTLE_MS = 1100; // after a startle, the next shot waits this long
// The nervousness meter's colours (the Unity app's PhotoView: calm, uneasy, edgy).
const NERVES_CALM = [0x5f, 0xd3, 0x6f];
const NERVES_UNEASY = [0xff, 0xc4, 0x3d];
const NERVES_EDGY = [0xff, 0x5a, 0x3c];
const mixRgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

/** Restart a CSS animation class on an element. */
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export class PhotoGame {
  /**
   * @param {object} cfg
   * @param {{count:(id:string)=>number, use:(id:string)=>boolean}} bag  the inventory
   */
  constructor(cfg, bag) {
    this.cfg = cfg;
    this.bag = bag;
    this.films = Object.entries(cfg.ITEMS).filter(([, it]) => it.film).map(([id]) => id); // cheapest first
    this.filmId = this.films[0];
    this.session = 0;
    this.phase = 'closed'; // aim → shutter → (gone: startled → aim) → done; or closed
    this.el = $('photo-game');
    this.el.classList.add('photo');
    this.el.innerHTML = `
      <canvas class="photo-canvas" id="photo-canvas" aria-hidden="true"></canvas>
      <div class="photo-shade" aria-hidden="true"></div>
      <div class="photo-ui" id="photo-ui">
        <div class="photo-frame" aria-hidden="true"></div>
        <div class="photo-top">
          <span class="photo-top-gap" aria-hidden="true"></span>
          <p class="photo-kicker" id="photo-kicker"></p>
          <span class="photo-light" id="photo-light" aria-label="Light">${svgIcon('ui:sun', { size: 20 })}</span>
        </div>
        <div class="photo-nerves" id="photo-nerves" aria-hidden="true"><i id="photo-nerves-icon">${svgIcon('ui:heart', { size: 14 })}</i><b><i id="photo-nerves-fill"></i></b></div>
        <div class="photo-focus" id="photo-focus" aria-hidden="true">
          <div class="photo-target"></div>
          <div class="photo-ring" id="photo-ring"></div>
          <i class="photo-spark" id="photo-spark">${svgIcon('ui:sparkles', { size: 22, color: '#ffd84d' })}</i>
          <i class="photo-alert" id="photo-alert">!</i>
        </div>
        <div class="photo-zoom" id="photo-zoom" aria-hidden="true"><i id="photo-zoom-fill"></i>${svgIcon('ui:zoom-in', { size: 16 })}</div>
        <div class="photo-pop" id="photo-pop" hidden></div>
        <div class="photo-bonuses" id="photo-bonuses"></div>
        <p class="photo-hint" id="photo-hint" aria-live="polite"></p>
        <div class="photo-bottom">
          <button class="film-pick photo-ctl" id="photo-film" type="button" aria-label="Change film" title="Change film"></button>
          ${closeDock('photo-leave', 'Leave it be')}
          <button class="btn-round btn-small-round berry-btn photo-ctl" id="photo-berry" type="button" aria-label="Offer a berry" title="Offer a berry">${svgIcon('art:berry', { size: 20, color: '#d94b6a' })}<span class="btn-badge" id="photo-berries"></span></button>
        </div>
      </div>
      <div class="photo-shutter" id="photo-shutter" aria-hidden="true"><i></i><i></i></div>
      <div class="photo-flash" id="photo-flash"></div>
      <div class="reveal" id="reveal" hidden>
        <div class="reveal-photo" id="reveal-photo"></div>
        <div class="reveal-tags" id="reveal-tags"></div>
        <h2 id="reveal-name"></h2>
        <p class="reveal-sci" id="reveal-sci"></p>
        <p class="reveal-meta" id="reveal-meta"></p>
        <p class="reveal-fact" id="reveal-fact"></p>
        <div class="reveal-chips" id="reveal-chips"></div>
        <ul class="reveal-rewards" id="reveal-rewards"></ul>
        <button class="btn-game" id="reveal-done" type="button"><span>Add to sticker book</span></button>
      </div>`;
    this.dom = Object.fromEntries(
      ['canvas', 'ui', 'leave', 'kicker', 'light', 'nerves', 'nerves-icon', 'nerves-fill', 'focus', 'ring', 'spark', 'alert', 'zoom', 'zoom-fill', 'pop', 'bonuses', 'hint', 'film', 'berry', 'berries', 'shutter', 'flash'].map((k) => [k, $(`photo-${k}`)])
    );
    this.dom.leave.classList.add('photo-ctl');
    this.dom.leave.addEventListener('click', () => this.#finish({ result: 'left' }));
    this.dom.film.addEventListener('click', () => this.#nextFilm());
    this.dom.berry.addEventListener('click', () => this.#berry());
    $('reveal-done').addEventListener('click', () => this.#close());
    // Buttons must not count as a tap on the scene.
    this.el.querySelectorAll('.photo-ctl').forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));
    this.el.addEventListener('keydown', (e) => this.#key(e));
    this.#installGestures();
    window.addEventListener('resize', () => this.isOpen && this.vf?.resize());
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** Total film of every kind. */
  filmLeft() {
    return this.films.reduce((n, id) => n + this.bag.count(id), 0);
  }

  /**
   * Show the shot. Resolves {result: 'observed', tier, film, bonuses, photo} or {result: 'left'}.
   * @param {{entry:object, known:boolean, biomeLabel:string, calm?:number, yawDeg?:number, seed?:number, tips?:number,
   *          tint?:string, shiny?:boolean,
   *          env:{ground:string, sky:string, horizon:string, snowy:boolean, night:boolean, weather?:string, biome?:string,
   *               sun:{azimuth:number, altitude:number}}}} o
   *   calm: startle multiplier from your buddy (its own kind stays calmer), 1 = none
   *   yawDeg: the direction you face on the map (the photo starts looking the same way)
   *   tips: how many observations the player has made (decides which tip to show)
   *   tint, shiny: its look (core/skins.js): the skin's colour, and a sparkle for a shiny
   */
  async open({ entry, known, biomeLabel, calm = 1, yawDeg = 0, seed = 1, tips = 0, tint = null, shiny = false, env }) {
    const session = ++this.session;
    if (!this.vf) {
      const { Viewfinder } = await import('../render/viewfinder.js');
      this.vf ??= new Viewfinder(this.dom.canvas);
      if (session !== this.session) return { result: 'left' };
    }
    const S = this.cfg.SNAP;
    this.entry = entry;
    this.plant = isStill(this.cfg.GROUPS, entry); // plants, trees, fungi: the calm mode
    this.el.classList.toggle('plant', this.plant);
    this.el.classList.remove('no-film');
    this.calm = calm;
    this.misses = 0;
    this.phase = 'aim';
    this.startled = false;
    this.berried = false;
    this.readyAt = 0;
    this.nervous = this.plant ? 0 : 0.15;
    this.yaw = yawDeg;
    this.orbit = 0; // degrees walked around it since the last frame
    this.orbitSpeed = 0; // degrees per second, smoothed
    this.moving = 0; // 0…1 (core/photo.js orbitMoving): feeds nervousness
    this.zoom = 0.35;
    this.sunUp = env.sun.altitude > -4;
    // Animals: faster breathing and a tighter window for rarer finds. Plants: a slow, even pull.
    ({ speed: this.speed, window: this.tolerance } = ringFor(entry, this.plant, S));
    this.angle = this.plant ? 0 : Math.PI / 2; // the ring starts at its widest and closes in: the first meeting comes in under a second
    this.t = 0;
    this.seen = []; // [{t, d}] the ring's distance from the target in recent frames (the grace window; a few small objects)
    this.momentUntil = 0;
    this.nextMoment = 2.5; // the first one comes soon, so new players see it
    this.tips = tips;
    this.tipShown = new Set();
    this.ringSize = 0;
    this.nervesShown = -1; // the meter's last drawn value (redrawn only when it changes)

    $('reveal').hidden = true;
    this.dom.ui.hidden = false;
    this.dom.pop.hidden = true;
    this.dom.bonuses.innerHTML = '';
    this.dom.focus.className = 'photo-focus';
    const where = biomeLabel.toLowerCase();
    const noun = groupNoun(this.cfg.GROUPS, entry);
    const title = known ? `${entry.name} · ${where}` : this.plant ? `An unfamiliar ${noun} · ${where}` : `A ${noun}? · ${where}`;
    this.dom.kicker.innerHTML = `${this.plant ? svgIcon('ui:leaf', { size: 16 }) : ''}<span>${esc(title)}</span>`;
    this.#hint(this.#startTip());
    if (!this.bag.count(this.filmId)) this.#nextFilm(true);
    this.#counts();

    this.el.style.setProperty('--sky', env.sky);
    this.el.hidden = false;
    replay(this.el, 'opening');
    this.vf.resize();
    this.vf.open({ entry, ...env, yawDeg, seed, still: this.plant, tint, shiny });
    this.el.focus?.({ preventScroll: true });
    this.#loop();
    return new Promise((resolve) => (this.resolve = resolve));
  }

  // --- the frame loop ------------------------------------------------------------------------

  #loop() {
    cancelAnimationFrame(this.raf);
    let last = performance.now();
    const step = (now) => {
      if (this.el.hidden || this.phase === 'done') return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      this.t += dt;
      this.angle += dt * this.speed;
      this.#orbitSpeed(dt);
      if (!this.plant) this.#animalMood(dt);
      const moment = this.t < this.momentUntil;

      this.vf.setView(this.yaw, this.zoom);
      this.vf.update(dt, { moment, nervous: this.nervous });
      this.#drawFocus(moment);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  /** The focus ring on the subject: the dashed target, the breathing ring, and their colours. */
  #drawFocus(moment) {
    const s = this.#ringScale();
    const d = Math.abs(s - 1);
    const w = this.#window();
    // Remember what was on screen, for the tap's grace window.
    this.seen.push({ t: this.t, d });
    while (this.seen.length > 2 && this.t - this.seen[0].t > this.cfg.SNAP.RING.GRACE_S) this.seen.shift();

    const { focus, ring } = this.dom;
    const sub = this.vf.subjectOnScreen();
    if (sub) {
      const max = 0.78 * Math.min(innerWidth, innerHeight);
      const size = Math.round(Math.min(max, Math.max(96, sub.r * 2.5)) / 2) * 2;
      if (size !== this.ringSize) {
        this.ringSize = size;
        focus.style.width = focus.style.height = `${size}px`;
      }
      focus.style.transform = `translate3d(${(sub.x - size / 2).toFixed(1)}px, ${(sub.y - size / 2).toFixed(1)}px, 0)`;
    }
    ring.style.transform = `scale(${s.toFixed(3)})`;
    // --near: 0 far … 1 on target; the dashed ring brightens as the moment comes.
    focus.style.setProperty('--near', Math.max(0, 1 - d / (3 * w)).toFixed(2));
    const live = this.phase === 'aim' && !this.startled;
    focus.classList.toggle('sharp', live && d < w);
    focus.classList.toggle('perfect', live && d < w / 3);
    focus.classList.toggle('hidden', !live);
    this.dom.spark.classList.toggle('on', moment && live);
    this.dom.alert.classList.toggle('on', this.nervous > 0.6 && live);
    this.dom.light.classList.toggle('on', this.#goodLight());
    this.dom['zoom-fill'].style.height = `${(this.zoom * 100).toFixed(0)}%`;
    this.dom.zoom.classList.toggle('close', !this.plant && this.zoom >= this.cfg.SNAP.CLOSEUP_ZOOM);
    if (!this.plant) this.#drawNerves();
  }

  /**
   * The nervousness meter under the title (animals only; hidden for plants by the stylesheet), as in
   * the Unity app: the fill is the nervousness 0…1, green → amber → red (where it may startle); its
   * heart beats faster as it rises, and the meter shakes while you walk round it fast (`moving`).
   */
  #drawNerves() {
    const { nerves, 'nerves-icon': icon, 'nerves-fill': fill } = this.dom;
    const n = Math.round(Math.min(1, Math.max(0, this.nervous)) * 100) / 100;
    if (n !== this.nervesShown) {
      this.nervesShown = n;
      const c = n < 0.45 ? mixRgb(NERVES_CALM, NERVES_UNEASY, n / 0.45) : mixRgb(NERVES_UNEASY, NERVES_EDGY, Math.min(1, (n - 0.45) / 0.4));
      fill.style.width = `${Math.max(6, n * 100)}%`;
      fill.style.background = c;
      icon.style.color = c;
      nerves.classList.toggle('high', n > 0.6);
    }
    const now = this.t;
    nerves.style.transform = this.moving > 0.15 ? `translateX(${(Math.sin(now * 38) * 2.2 * this.moving).toFixed(1)}px)` : '';
    const beat = Math.max(0, Math.sin(now * Math.PI * (1.2 + 2.6 * n))) ** 6;
    icon.style.transform = `scale(${(1 + beat * (0.12 + 0.3 * n)).toFixed(3)})`;
  }

  /** How fast you walk around it: the drag's degrees this frame, smoothed into degrees per second → moving 0…1. */
  #orbitSpeed(dt) {
    if (dt <= 0) return;
    this.orbitSpeed += (this.orbit / dt - this.orbitSpeed) * smoothingFactor(ORBIT_SMOOTH, dt);
    this.orbit = 0;
    this.moving = orbitMoving(this.orbitSpeed, this.cfg.SNAP);
  }

  /** Animals only: nervousness (rises while you're close or orbit fast, settles while you hold back) and moments. */
  #animalMood(dt) {
    this.nervous = nervousnessStep(this.nervous, { zoom: this.zoom, berried: this.berried, moving: this.moving }, dt, this.cfg.SNAP);
    // Moments: now and then it strikes a pose (not while nervous or just startled).
    if (this.t >= this.nextMoment && !this.startled) {
      if (this.nervous < 0.75) {
        this.momentUntil = this.t + this.cfg.SNAP.MOMENT_S * (this.berried ? 1.5 : 1);
        if (this.tips >= 1) this.#tipOnce('moment');
      }
      this.nextMoment = this.t + rand(this.cfg.SNAP.MOMENT_EVERY_S);
    }
  }

  /** The ring's size relative to the target (1 = on the outline), core/photo.js. */
  #ringScale() {
    return ringScale(this.angle, this.plant, this.cfg.SNAP);
  }

  /** The focus window right now: species × berry × film. */
  #window() {
    return this.tolerance * (this.cfg.ITEMS[this.filmId]?.film?.window || 1);
  }

  #goodLight() {
    return this.sunUp && this.vf.sunBehindDeg() < this.cfg.SNAP.LIGHT_ANGLE;
  }

  /** What the player sees right now (the best ring of the grace window), for a tap. */
  #aim() {
    let d = Infinity;
    for (const f of this.seen) d = Math.min(d, f.d);
    if (d === Infinity) d = Math.abs(this.#ringScale() - 1);
    return { d, moment: this.t < this.momentUntil + 0.12 };
  }

  // --- input ---------------------------------------------------------------------------------

  #installGestures() {
    const ui = this.dom.ui;
    const pts = new Map();
    let tap = null; // the press that may become a Snap: where, when, and what the player saw
    let pinch = 0;
    ui.addEventListener('pointerdown', (e) => {
      if (this.phase !== 'aim') return;
      try {
        ui.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic events */
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) tap = { x: e.clientX, y: e.clientY, at: performance.now(), moved: 0, aim: this.#aim() };
      else {
        tap = null; // two fingers: a pinch, not a tap
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    ui.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        this.#zoomBy((dist - pinch) / 260);
        pinch = dist;
        return;
      }
      if (tap) tap.moved += Math.hypot(dx, dy);
      if (!tap || tap.moved > TAP_MOVE_PX) {
        // Drag: sideways walks around the animal (the camera orbits; it seems to turn with your
        // finger), up/down zooms. Walking around it fast makes it nervous.
        this.#orbitBy(dx * DRAG_DEG_PER_PX);
        this.#zoomBy(-dy / 320);
        this.#tipOnce('light', this.plant || this.tips >= 3);
      }
    });
    const up = (e) => {
      const was = pts.delete(e.pointerId);
      if (!was) return;
      if (tap && pts.size === 0 && tap.moved <= TAP_MOVE_PX && performance.now() - tap.at < TAP_MAX_MS) this.#snap(tap.aim);
      if (pts.size === 0) tap = null;
    };
    ui.addEventListener('pointerup', up);
    ui.addEventListener('pointercancel', (e) => {
      pts.delete(e.pointerId);
      tap = null;
    });
    ui.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.phase === 'aim') this.#zoomBy(-e.deltaY / 600);
      },
      { passive: false }
    );
  }

  /** Walk around the animal by `deg` degrees (the camera orbits; the scenery and the sun move). */
  #orbitBy(deg) {
    this.yaw += deg;
    this.orbit += Math.abs(deg);
  }

  #zoomBy(d) {
    const before = this.zoom;
    this.zoom = Math.min(1, Math.max(0, this.zoom + d));
    if (!this.plant && before < this.cfg.SNAP.CLOSEUP_ZOOM && this.zoom >= this.cfg.SNAP.CLOSEUP_ZOOM) this.#tipOnce('closeup', this.tips >= 2);
  }

  #key(e) {
    e.stopPropagation(); // don't walk the demo player while this is open
    if (e.key === 'Escape') return this.#finish({ result: 'left' });
    if (this.phase !== 'aim') return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) this.#snap(this.#aim());
    } else if (e.key === 'ArrowLeft') this.#orbitBy(-8);
    else if (e.key === 'ArrowRight') this.#orbitBy(8);
    else if (e.key === 'ArrowUp') this.#zoomBy(0.08);
    else if (e.key === 'ArrowDown') this.#zoomBy(-0.08);
  }

  // --- hints: one at a time, more as you play ------------------------------------------------

  #startTip() {
    if (this.plant) return this.tips < 4 ? this.cfg.SNAP.PLANT.TIP : this.cfg.SNAP.BONUSES.light.tip;
    if (this.tips < 2) return 'Tap anywhere when the rings meet';
    const unlocked = ['moment', 'closeup', 'light'].slice(0, Math.min(3, 1 + Math.floor((this.tips - 2) / 2)));
    return this.cfg.SNAP.BONUSES[unlocked[this.tips % unlocked.length]].tip;
  }

  #tipOnce(key, allowed = true) {
    if (!allowed || this.tipShown.has(key) || this.tips > 12) return;
    this.tipShown.add(key);
    this.#hint(this.cfg.SNAP.BONUSES[key].tip);
  }

  /** One line near the bottom; it fades after a few seconds unless it must stay (out of film). */
  #hint(text, { stay = false } = {}) {
    const el = this.dom.hint;
    clearTimeout(this.hintTimer);
    el.textContent = text;
    replay(el, 'show');
    if (!stay) this.hintTimer = setTimeout(() => el.classList.remove('show'), HINT_MS);
  }

  // --- film and berries ------------------------------------------------------------------------

  #counts() {
    const it = this.cfg.ITEMS[this.filmId];
    const n = this.bag.count(this.filmId);
    const pick = this.dom.film;
    pick.style.setProperty('--c', it.color);
    pick.innerHTML = `${svgIcon(it.icon, { size: 18, color: it.color })}<b>${n}</b><small>${esc(it.short || it.label)}</small>`;
    pick.classList.toggle('out', this.filmLeft() === 0);
    pick.disabled = this.films.filter((id) => this.bag.count(id) > 0).length < 2 && n > 0;
    const berries = this.bag.count('berry');
    this.dom.berries.textContent = String(berries);
    this.dom.berry.disabled = berries === 0 || this.berried;
    this.dom.berry.classList.toggle('used', this.berried);
  }

  /** Switch to the next kind of film you have (better film = wider window, fewer escapes). */
  #nextFilm(silent = false) {
    const have = this.films.filter((id) => this.bag.count(id) > 0);
    if (!have.length) return;
    const i = have.indexOf(this.filmId);
    this.filmId = have[(i + 1) % have.length];
    if (!silent) {
      this.#counts();
      replay(this.dom.film, 'bump');
      this.#hint(`${this.cfg.ITEMS[this.filmId].label} loaded.`);
    }
  }

  #berry() {
    if (this.plant || this.berried || this.phase !== 'aim' || !this.bag.use('berry')) return;
    const B = this.cfg.BERRY_EFFECT;
    this.momentUntil = 0;
    this.nextMoment = this.t + 1.5;
    this.speed *= B.SPEED; // the ring's angle carries on, so it just slows down
    this.tolerance *= B.WINDOW;
    this.nervous *= 0.5;
    this.berried = true;
    this.#hint('It takes the berry and calms down.');
    this.#counts();
  }

  // --- the shot ----------------------------------------------------------------------------------

  /** Blur the scene for a moment: 'blurry' (a miss) or 'startled' (a smear, as if it moved). One at a time. */
  #smear(cls) {
    this.dom.canvas.classList.remove('blurry', 'startled');
    replay(this.dom.canvas, cls);
  }

  /** Big word over the scene: the shot tier, or "Blurry", or "Startled!". */
  #pop(text, color) {
    const el = this.dom.pop;
    el.textContent = text;
    el.style.setProperty('--c', color);
    el.hidden = false;
    replay(el, 'show');
  }

  /** @param {{d:number, moment:boolean}} aim  what the player saw when the finger came down */
  async #snap(aim) {
    if (this.phase !== 'aim' || this.startled || this.el.hidden) return;
    if (performance.now() < this.readyAt) return; // the shutter is still recovering from a miss
    if (!this.bag.use(this.filmId)) {
      if (this.filmLeft()) {
        this.#nextFilm(true);
        this.#hint('Out of that film: switched to another.');
      } else {
        this.el.classList.add('no-film');
        this.#hint('Out of film. Visit a stop to get more.', { stay: true });
        replay(this.dom.film, 'shake');
      }
      this.#counts();
      return;
    }
    const session = this.session;
    const film = this.filmId;
    if (!this.bag.count(film) && this.filmLeft()) this.#nextFilm(true);
    this.#counts();
    replay(this.dom.film, 'bump');
    replay(this.dom.shutter, 'on');
    replay(this.dom.flash, 'on');
    const S = this.cfg.SNAP;
    const tier = shotTier(aim.d, this.#window(), this.plant); // plants never blur
    if (!tier) {
      this.misses++;
      this.readyAt = performance.now() + S.RING.MISS_COOLDOWN_MS;
      this.nervous = Math.min(1, this.nervous + S.NERVOUS.MISS);
      this.#smear('blurry');
      this.#pop('Blurry', '#8a979e');
      this.#hint(this.misses > 2 ? 'Take your time: wait until the rings meet.' : 'A bit blurry. Try again.');
      buzz(20);
      return;
    }
    const T = S.TIERS[tier];
    const kept = bonusesFor({ moment: aim.moment, zoom: this.zoom, light: this.#goodLight() }, this.plant, S);
    const photo = this.vf.capture();
    this.phase = 'shutter';
    this.#pop(T.label, T.color);
    this.dom.bonuses.innerHTML = kept.map((b, i) => `<span style="animation-delay:${0.15 + i * 0.12}s">${svgIcon(S.BONUSES[b].icon, { size: 16 })}${esc(S.BONUSES[b].label)}</span>`).join('');
    buzz(tier === 'perfect' || kept.length ? [20, 30, 20] : 20);
    await wait(this.plant ? 750 : 850);
    if (session !== this.session) return; // left (or a new one opened) meanwhile
    if (this.plant) return this.#finish({ result: 'observed', tier, film, bonuses: kept, photo }); // plants hold still: the photo is yours

    // Does it startle as the shutter clicks? A better shot, film, a berry, your buddy and a calm
    // animal all make that less likely.
    const escape = escapeChance(
      { rarity: this.entry.rarity, tier, filmEscape: this.cfg.ITEMS[film].film?.escape ?? 1, berried: this.berried, calm: this.calm, nervous: this.nervous },
      S,
      this.cfg.BERRY_EFFECT.ESCAPE
    );
    if (Math.random() >= escape) return this.#finish({ result: 'observed', tier, film, bonuses: kept, photo });

    // The fail state: it startles just as the shutter clicks. Nothing moves in the scene: the shot
    // is blurred as if it moved, the film is used, nothing is recorded, and you can try again.
    this.phase = 'gone';
    this.startled = true;
    this.dom.bonuses.innerHTML = '';
    this.#smear('startled');
    this.#pop('Startled!', '#e2603a');
    this.#hint(this.nervous > 0.6 ? 'It was nervous and startled. Give it space, and walk around it slowly.' : 'It flinched just as you took the shot. Try again.');
    buzz([30, 40, 30]);
    await wait(STARTLE_MS);
    if (session !== this.session) return;
    this.startled = false;
    this.nervous = Math.min(1, this.nervous + 0.1);
    this.#counts();
    this.phase = 'aim';
  }

  #finish(result) {
    const resolve = this.resolve;
    this.resolve = null;
    if (result.result === 'left') this.#close();
    else {
      this.phase = 'done';
      cancelAnimationFrame(this.raf);
    }
    resolve?.(result);
  }

  /**
   * Turn the scene into the reveal card: your photo, the name, a fact, the rewards. A species you
   * have met before gets a shorter card (no fact or chips): quicker to tap through.
   * @param {{entry, record, first:boolean, newBest?:boolean, tier:string, photo?:string|null,
   *          look?:{id:string|null, label:string|null, tint:string, skinTint:string, shiny:boolean, newLook:boolean},
   *          rewards:{icon:string,label:string,value:string,color?:string}[], chips:{icon:string,label:string}[]}} o
   *   look: its look (core/skins.js): a "Shiny!" or "New look!" tag (a skin you hadn't met, on a species you
   *   had), and the skin's name on the meta line with a dot in its colour ("Dusky look"; Classic isn't named).
   *   tint = what it looked like (a shiny's colour), skinTint = its seeded skin's colour.
   */
  reveal({ entry, record, first, newBest = false, tier, photo, look = null, rewards, chips }) {
    if (this.el.hidden) return;
    this.dom.ui.hidden = true;
    const r = $('reveal');
    r.hidden = false;
    r.classList.toggle('compact', !first);
    r.style.setProperty('--tint', entry.tint);
    const T = this.cfg.SNAP.TIERS[tier];
    $('reveal-photo').innerHTML = photo
      ? `<img src="${photo}" alt="Your photo of the ${esc(entry.name.toLowerCase())}" />`
      : `<span class="reveal-art">${svgIcon(`art:${entry.art}`, { size: 72, color: '#ffffff', stroke: 1.8 })}</span>`;
    const named = look?.label && look.id !== this.cfg.SKINS.LIST[0].id ? `${look.label} look` : ''; // Classic isn't named
    const lookTag = !look
      ? ''
      : look.shiny
        ? `<span class="tag tag-shiny" style="--c:${look.tint}">${svgIcon('ui:sparkles', { size: 12 })}Shiny!</span>`
        : look.newLook && !first
          ? `<span class="tag tag-look" style="--c:${look.tint}" title="${esc(named || `${look.label} look`)}">New look!</span>`
          : '';
    $('reveal-tags').innerHTML =
      `<span class="tag tag-shot" style="--c:${T.color}">${esc(T.label)}</span>` +
      (first ? '<span class="tag tag-new">New</span>' : newBest ? '<span class="tag tag-new">Best photo yet</span>' : `<span class="tag tag-seen">Seen ${record.count}×</span>`) +
      lookTag;
    $('reveal-name').textContent = entry.name;
    $('reveal-sci').textContent = entry.sci || '';
    const stars = '★'.repeat(entry.rarity) + '☆'.repeat(4 - entry.rarity);
    $('reveal-meta').innerHTML =
      `${esc(groupLabel(this.cfg.GROUPS, entry.group))} · <span class="stars" aria-label="${esc(this.cfg.RARITY[entry.rarity])}">${stars}</span> ${esc(this.cfg.RARITY[entry.rarity] || '')}` +
      (named ? ` · <span class="look-name" style="--c:${look.skinTint || look.tint}">${esc(named)}</span>` : '');
    $('reveal-fact').textContent = entry.fact || '';
    $('reveal-chips').innerHTML = chips.map((c) => `<span class="chip">${svgIcon(c.icon, { size: 14 })}${esc(c.label)}</span>`).join('');
    $('reveal-rewards').innerHTML = rewards
      .map((w, i) => `<li style="animation-delay:${0.35 + i * 0.08}s">${svgIcon(w.icon, { size: 16, color: w.color })}<span>${esc(w.label)}</span><b>${esc(w.value)}</b></li>`)
      .join('');
    $('reveal-done').focus({ preventScroll: true });
  }

  /** Close the whole thing (also cancels any shot still in flight). */
  #close() {
    this.session++;
    this.phase = 'closed';
    cancelAnimationFrame(this.raf);
    clearTimeout(this.hintTimer);
    this.el.hidden = true;
    this.vf?.clear();
    const cb = this.onClosed;
    this.onClosed = null;
    cb?.();
  }

  /** Close from outside (e.g. the flow failed); resolves a waiting open() as 'left'. */
  close() {
    if (this.isOpen) this.#finish({ result: 'left' });
  }
}
