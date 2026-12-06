// "Observe": the photo game, full screen, with the animal's real 3D model (render/viewfinder.js).
// No AI and no device camera: what you meet comes from the seeded spawn.
//
// Easy to start: a focus ring breathes around the animal. Tap ANYWHERE when it turns green.
// How close the ring is to the animal's outline decides the shot: Clear, Sharp or Perfect
// (CONFIG.SNAP.TIERS; our words for Nice/Great/Excellent). Misses are just blurry.
//
// Depth to discover (CONFIG.SNAP.BONUSES), like curveballs and throw distance:
//   • Moment    – now and then it turns to look at you (sparkles). Snap then.
//   • Close-up  – pinch / drag up / scroll to get closer. Closeness makes it nervous.
//   • Good light – drag sideways to walk around it. The light comes from the real sun, so with
//                  the sun behind you its face is lit (the sun icon lights up).
// Nervousness (0…1) rises while you're close and with every blurry shot, and settles while you
// wait. It decides, with the shot, the film, a berry and your buddy, how likely the animal is to
// dart out of frame at the last second (then you try again). Every Snap uses one film.
// Tips appear one at a time as you play more, so new players only see "tap when it's green".

import { svgIcon } from '../data/icons.js';
import { esc } from './format.js';
import { buzz } from './rewards.js';

const $ = (id) => document.getElementById(id);
const NOUN = { bird: 'bird', mammal: 'mammal', insect: 'insect', spider: 'spider', mollusc: 'snail', amphibian: 'amphibian', reptile: 'reptile', fish: 'fish', plant: 'plant', tree: 'tree', fungus: 'mushroom' };
const PLANTS = new Set(['plant', 'tree', 'fungus']);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = ([a, b]) => a + Math.random() * (b - a);
const TAP_MOVE_PX = 12; // a press that moves less than this is a tap (= Snap)

export class ObserveUI {
  /**
   * @param {object} cfg
   * @param {{count:(id:string)=>number, use:(id:string)=>boolean}} bag  the inventory
   */
  constructor(cfg, bag) {
    this.cfg = cfg;
    this.bag = bag;
    this.films = Object.entries(cfg.ITEMS).filter(([, it]) => it.film).map(([id]) => id); // cheapest first
    this.filmId = this.films[0];
    this.el = $('observe');
    this.el.classList.add('shoot');
    this.el.innerHTML = `
      <canvas class="shoot-canvas" id="shoot-canvas" aria-hidden="true"></canvas>
      <div class="shoot-ui" id="shoot-ui">
        <div class="shoot-top">
          <button class="btn-round btn-small-round shoot-ctl" id="shoot-leave" type="button" aria-label="Leave it be">${svgIcon('ui:x', { size: 20 })}</button>
          <p class="shoot-kicker" id="shoot-kicker"></p>
          <span class="shoot-light" id="shoot-light" aria-label="Light">${svgIcon('ui:sun', { size: 20 })}</span>
        </div>
        <div class="shoot-ring" id="shoot-ring" aria-hidden="true">
          <i class="shoot-spark" id="shoot-spark">${svgIcon('ui:sparkles', { size: 22, color: '#ffd84d' })}</i>
          <i class="shoot-alert" id="shoot-alert">!</i>
        </div>
        <div class="shoot-zoom" id="shoot-zoom" aria-hidden="true"><i id="shoot-zoom-fill"></i>${svgIcon('ui:zoom-in', { size: 16 })}</div>
        <div class="shoot-pop" id="shoot-pop" hidden></div>
        <div class="shoot-bonuses" id="shoot-bonuses"></div>
        <p class="shoot-hint" id="shoot-hint" aria-live="polite"></p>
        <div class="shoot-bottom">
          <button class="film-pick shoot-ctl" id="shoot-film" type="button" aria-label="Change film" title="Change film"></button>
          <button class="btn-round btn-small-round berry-btn shoot-ctl" id="shoot-berry" type="button" aria-label="Offer a berry" title="Offer a berry">${svgIcon('art:berry', { size: 20, color: '#d94b6a' })}<span class="btn-badge" id="shoot-berries"></span></button>
        </div>
      </div>
      <div class="shoot-flash" id="shoot-flash"></div>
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
    $('shoot-leave').addEventListener('click', () => this.#finish({ result: 'left' }));
    $('shoot-film').addEventListener('click', () => this.#nextFilm());
    $('shoot-berry').addEventListener('click', () => this.#berry());
    $('reveal-done').addEventListener('click', () => this.#close());
    // Buttons must not count as a tap on the scene.
    this.el.querySelectorAll('.shoot-ctl').forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));
    this.el.addEventListener('keydown', (e) => this.#key(e));
    this.#installGestures();
    window.addEventListener('resize', () => this.vf?.resize());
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
   *          env:{ground:string, sky:string, horizon:string, snowy:boolean, night:boolean, sun:{azimuth:number, altitude:number}}}} o
   *   calm: escape multiplier from your buddy (its own kind stays calmer), 1 = none
   *   yawDeg: the direction you face on the map (the photo starts looking the same way)
   *   tips: how many observations the player has made (decides which tip to show)
   */
  async open({ entry, known, biomeLabel, calm = 1, yawDeg = 0, seed = 1, tips = 0, env }) {
    if (!this.vf) {
      const { Viewfinder } = await import('../render/viewfinder.js');
      this.vf = new Viewfinder($('shoot-canvas'));
    }
    this.entry = entry;
    this.calm = calm;
    this.misses = 0;
    this.busy = false;
    this.escaping = false;
    this.berried = false;
    this.nervous = 0.15;
    this.yaw = yawDeg;
    this.zoom = 0.35;
    this.sunUp = env.sun.altitude > -4;
    // Faster breathing and a tighter window for rarer finds.
    this.speed = 1.6 + entry.rarity * 0.45; // radians per second
    this.tolerance = [0, 0.16, 0.13, 0.1, 0.08][entry.rarity] || 0.12;
    this.t = 0;
    this.momentUntil = 0;
    this.nextMoment = 2.5; // the first one comes soon, so new players see it
    this.tips = tips;
    this.tipShown = new Set();

    $('reveal').hidden = true;
    $('shoot-ui').hidden = false;
    $('shoot-pop').hidden = true;
    $('shoot-bonuses').innerHTML = '';
    const where = biomeLabel.toLowerCase();
    const noun = NOUN[entry.group] || 'creature';
    $('shoot-kicker').textContent = known ? `${entry.name} · ${where}` : PLANTS.has(entry.group) ? `An unfamiliar ${noun} · ${where}` : `A ${noun}? · ${where}`;
    this.#hint(this.#startTip());
    if (!this.bag.count(this.filmId)) this.#nextFilm(true);
    this.#counts();

    this.el.hidden = false;
    this.vf.resize();
    this.vf.open({ entry, ...env, yawDeg, seed });
    this.el.focus?.({ preventScroll: true });
    this.#loop();
    return new Promise((resolve) => (this.resolve = resolve));
  }

  // --- the frame loop ------------------------------------------------------------------------

  #loop() {
    cancelAnimationFrame(this.raf);
    let last = performance.now();
    const step = (now) => {
      if (this.el.hidden || !$('reveal').hidden) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      this.t += dt;
      const N = this.cfg.SNAP.NERVOUS;
      // Nervousness: rises while you're close, settles while you keep your distance.
      const close = Math.max(0, (this.zoom - 0.45) / 0.55);
      this.nervous += (close * N.CLOSE_RATE * (this.berried ? 0.5 : 1) - N.SETTLE_RATE * (1 - close)) * dt;
      this.nervous = Math.min(1, Math.max(0, this.nervous));
      // Moments: now and then it turns to look at you (not while nervous or running off).
      if (this.t >= this.nextMoment && !this.escaping) {
        if (this.nervous < 0.75) {
          this.momentUntil = this.t + this.cfg.SNAP.MOMENT_S * (this.berried ? 1.5 : 1);
          if (this.tips >= 1) this.#tipOnce('moment');
        }
        this.nextMoment = this.t + rand(this.cfg.SNAP.MOMENT_EVERY_S);
      }
      const moment = this.t < this.momentUntil;

      this.vf.setView(this.yaw, this.zoom);
      this.vf.update(dt, { moment, nervous: this.nervous, escaping: this.escaping });

      // The focus ring sits on the animal and breathes.
      const s = this.#ringScale();
      const w = this.#window();
      const d = Math.abs(s - 1);
      const sub = this.vf.subjectOnScreen();
      const ring = $('shoot-ring');
      if (sub) {
        const size = Math.min(300, Math.max(110, sub.r * 2.6));
        ring.style.width = ring.style.height = `${size.toFixed(0)}px`;
        ring.style.left = `${sub.x.toFixed(1)}px`;
        ring.style.top = `${sub.y.toFixed(1)}px`;
      }
      ring.style.transform = `translate(-50%, -50%) scale(${s.toFixed(3)})`;
      ring.classList.toggle('sharp', d < w && !this.escaping);
      ring.classList.toggle('perfect', d < w / 3 && !this.escaping);
      $('shoot-spark').classList.toggle('on', moment);
      $('shoot-alert').classList.toggle('on', this.nervous > 0.6 && !this.escaping);
      $('shoot-light').classList.toggle('on', this.#goodLight());
      $('shoot-zoom-fill').style.height = `${(this.zoom * 100).toFixed(0)}%`;
      $('shoot-zoom').classList.toggle('close', this.zoom >= this.cfg.SNAP.CLOSEUP_ZOOM);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  #ringScale() {
    return 1 + 0.55 * Math.sin(this.t * this.speed);
  }

  /** The focus window right now: species × berry × film. */
  #window() {
    return this.tolerance * (this.cfg.ITEMS[this.filmId]?.film?.window || 1);
  }

  #goodLight() {
    return this.sunUp && this.vf.sunBehindDeg() < this.cfg.SNAP.LIGHT_ANGLE;
  }

  // --- input ---------------------------------------------------------------------------------

  #installGestures() {
    const ui = $('shoot-ui');
    const pts = new Map();
    let tap = null; // the press that may become a Snap
    let pinch = 0;
    ui.addEventListener('pointerdown', (e) => {
      if (this.busy || !$('reveal').hidden) return;
      try {
        ui.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic events */
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) tap = { x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 };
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
        // Drag: sideways walks around the animal, up/down zooms the lens.
        this.yaw -= dx * 0.4;
        this.#zoomBy(-dy / 320);
        this.#tipOnce('light', this.tips >= 3);
      }
    });
    const up = (e) => {
      const was = pts.delete(e.pointerId);
      if (!was) return;
      if (tap && pts.size === 0 && tap.moved <= TAP_MOVE_PX && performance.now() - tap.at < 600) this.#snap();
      tap = null;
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
        this.#zoomBy(-e.deltaY / 600);
      },
      { passive: false }
    );
  }

  #zoomBy(d) {
    const before = this.zoom;
    this.zoom = Math.min(1, Math.max(0, this.zoom + d));
    if (before < this.cfg.SNAP.CLOSEUP_ZOOM && this.zoom >= this.cfg.SNAP.CLOSEUP_ZOOM) this.#tipOnce('closeup', this.tips >= 2);
  }

  #key(e) {
    e.stopPropagation(); // don't walk the demo player while this is open
    if (e.key === 'Escape') return this.#finish({ result: 'left' });
    if (!$('reveal').hidden) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      this.#snap();
    } else if (e.key === 'ArrowLeft') this.yaw += 8;
    else if (e.key === 'ArrowRight') this.yaw -= 8;
    else if (e.key === 'ArrowUp') this.#zoomBy(0.08);
    else if (e.key === 'ArrowDown') this.#zoomBy(-0.08);
  }

  // --- hints: one at a time, more as you play ------------------------------------------------

  #startTip() {
    if (this.tips < 2) return 'Tap anywhere when the ring turns green';
    const unlocked = ['moment', 'closeup', 'light'].slice(0, Math.min(3, 1 + Math.floor((this.tips - 2) / 2)));
    return this.cfg.SNAP.BONUSES[unlocked[this.tips % unlocked.length]].tip;
  }

  #tipOnce(key, allowed = true) {
    if (!allowed || this.tipShown.has(key) || this.tips > 12) return;
    this.tipShown.add(key);
    this.#hint(this.cfg.SNAP.BONUSES[key].tip);
  }

  #hint(text) {
    const el = $('shoot-hint');
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  // --- film and berries ------------------------------------------------------------------------

  #counts() {
    const it = this.cfg.ITEMS[this.filmId];
    const n = this.bag.count(this.filmId);
    const pick = $('shoot-film');
    pick.style.setProperty('--c', it.color);
    pick.innerHTML = `${svgIcon(it.icon, { size: 18, color: it.color })}<b>${n}</b><small>${esc(it.short || it.label)}</small>`;
    pick.classList.toggle('out', this.filmLeft() === 0);
    pick.disabled = this.films.filter((id) => this.bag.count(id) > 0).length < 2 && n > 0;
    const berries = this.bag.count('berry');
    $('shoot-berries').textContent = String(berries);
    $('shoot-berry').disabled = berries === 0 || this.berried;
    $('shoot-berry').classList.toggle('used', this.berried);
  }

  /** Switch to the next kind of film you have (better film = wider window, fewer escapes). */
  #nextFilm(silent = false) {
    const have = this.films.filter((id) => this.bag.count(id) > 0);
    if (!have.length) return;
    const i = have.indexOf(this.filmId);
    this.filmId = have[(i + 1) % have.length];
    if (!silent) {
      this.#counts();
      this.#hint(`${this.cfg.ITEMS[this.filmId].label} loaded.`);
    }
  }

  #berry() {
    if (this.berried || this.busy || !this.bag.use('berry')) return;
    const B = this.cfg.BERRY_EFFECT;
    // Keep the ring's phase continuous when slowing it down.
    this.t = (this.t * this.speed) / (this.speed * B.SPEED);
    this.momentUntil = 0;
    this.nextMoment = this.t + 1.5;
    this.speed *= B.SPEED;
    this.tolerance *= B.WINDOW;
    this.nervous *= 0.5;
    this.berried = true;
    this.#hint(PLANTS.has(this.entry.group) ? 'The wind drops. Steady now.' : 'It takes the berry and calms down.');
    this.#counts();
  }

  // --- the shot ----------------------------------------------------------------------------------

  /** Big word over the scene: the shot tier, or "Blurry", or "Gone!". */
  #pop(text, color) {
    const el = $('shoot-pop');
    el.textContent = text;
    el.style.setProperty('--c', color);
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  #flash() {
    const f = $('shoot-flash');
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  }

  async #snap() {
    if (this.busy || this.escaping || this.el.hidden) return;
    if (!this.bag.use(this.filmId)) {
      if (this.filmLeft()) this.#nextFilm(true);
      this.#hint(this.filmLeft() ? 'Out of that film: switched to another.' : 'Out of film. Visit a stop to get more.');
      this.#counts();
      return;
    }
    const film = this.filmId;
    if (!this.bag.count(film) && this.filmLeft()) this.#nextFilm(true);
    this.#counts();
    this.#flash();
    const S = this.cfg.SNAP;
    const d = Math.abs(this.#ringScale() - 1);
    const w = this.#window();
    if (d >= w) {
      this.misses++;
      this.nervous = Math.min(1, this.nervous + S.NERVOUS.MISS);
      this.#pop('Blurry', '#8a979e');
      this.#hint(this.misses > 2 ? 'Take your time: wait for the green ring.' : 'A bit blurry. Try again.');
      buzz(20);
      return;
    }
    const tier = d < w / 3 ? 'perfect' : d < (2 * w) / 3 ? 'sharp' : 'clear';
    const T = S.TIERS[tier];
    const bonuses = [];
    if (this.t < this.momentUntil) bonuses.push('moment');
    if (this.zoom >= S.CLOSEUP_ZOOM) bonuses.push('closeup');
    if (this.#goodLight()) bonuses.push('light');
    const photo = this.vf.capture();
    this.#pop(T.label, T.color);
    $('shoot-bonuses').innerHTML = bonuses.map((b) => `<span>${svgIcon(S.BONUSES[b].icon, { size: 16 })}${esc(S.BONUSES[b].label)}</span>`).join('');
    buzz(tier === 'perfect' || bonuses.length ? [20, 30, 20] : 20);

    // Does it dart out of frame at the last second? A better shot, film, a berry, your buddy and
    // a calm animal all make that less likely.
    const N = S.NERVOUS;
    const e = this.entry;
    const escape =
      S.ESCAPE_BASE[e.rarity] *
      (PLANTS.has(e.group) ? S.PLANT_ESCAPE : 1) *
      T.escape *
      (this.cfg.ITEMS[film].film?.escape ?? 1) *
      (this.berried ? this.cfg.BERRY_EFFECT.ESCAPE : 1) *
      this.calm *
      (N.ESCAPE_CALM + (N.ESCAPE_NERVOUS - N.ESCAPE_CALM) * this.nervous);
    this.busy = true;
    await wait(750);
    if (Math.random() < escape) {
      // The fail state: it leaves the frame just as the shutter clicks. It comes back; try again.
      this.escaping = true;
      $('shoot-bonuses').innerHTML = '';
      this.#pop(PLANTS.has(e.group) ? 'Wind!' : 'Gone!', '#c0392b');
      this.#hint(PLANTS.has(e.group) ? 'A gust of wind shook it right as you snapped.' : this.nervous > 0.6 ? 'It was nervous and darted off. Give it some space.' : 'It darted out of frame! It is coming back.');
      await wait(1500);
      this.escaping = false;
      this.nervous = Math.min(1, this.nervous + 0.1);
      this.busy = false;
      $('shoot-bonuses').innerHTML = '';
      this.#counts();
      return;
    }
    this.#finish({ result: 'observed', tier, film, bonuses, photo });
  }

  #finish(result) {
    if (result.result === 'left') this.#close();
    else cancelAnimationFrame(this.raf);
    this.resolve?.(result);
    this.resolve = null;
  }

  /**
   * Turn the scene into the reveal card: your photo, the name, a fact, the rewards.
   * @param {{entry, record, first:boolean, tier:string, photo?:string|null,
   *          rewards:{icon:string,label:string,value:string,color?:string}[], chips:{icon:string,label:string}[]}} o
   */
  reveal({ entry, record, first, tier, photo, rewards, chips }) {
    $('shoot-ui').hidden = true;
    const r = $('reveal');
    r.hidden = false;
    r.style.setProperty('--tint', entry.tint);
    const T = this.cfg.SNAP.TIERS[tier];
    $('reveal-photo').innerHTML = photo
      ? `<img src="${photo}" alt="Your photo of the ${esc(entry.name.toLowerCase())}" />`
      : `<span class="reveal-art">${svgIcon(`art:${entry.art}`, { size: 72, color: '#ffffff', stroke: 1.8 })}</span>`;
    $('reveal-tags').innerHTML =
      `<span class="tag tag-shot" style="--c:${T.color}">${esc(T.label)}</span>` +
      (first ? '<span class="tag tag-new">New</span>' : `<span class="tag tag-seen">Seen ${record.count}×</span>`);
    $('reveal-name').textContent = entry.name;
    $('reveal-sci').textContent = entry.sci || '';
    const stars = '★'.repeat(entry.rarity) + '☆'.repeat(4 - entry.rarity);
    $('reveal-meta').innerHTML = `${esc(this.cfg.GROUPS[entry.group] || entry.group)} · <span class="stars" aria-label="${esc(this.cfg.RARITY[entry.rarity])}">${stars}</span> ${esc(this.cfg.RARITY[entry.rarity] || '')}`;
    $('reveal-fact').textContent = entry.fact || '';
    $('reveal-chips').innerHTML = chips.map((c) => `<span class="chip">${svgIcon(c.icon, { size: 14 })}${esc(c.label)}</span>`).join('');
    $('reveal-rewards').innerHTML = rewards
      .map((w) => `<li>${svgIcon(w.icon, { size: 16, color: w.color })}<span>${esc(w.label)}</span><b>${esc(w.value)}</b></li>`)
      .join('');
    $('reveal-done').focus({ preventScroll: true });
  }

  #close() {
    cancelAnimationFrame(this.raf);
    this.el.hidden = true;
    this.vf?.clear();
    const cb = this.onClosed;
    this.onClosed = null;
    cb?.();
  }
}
