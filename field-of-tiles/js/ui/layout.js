/** Keeps the player, or the globe, in the part of the screen that nothing covers. */

/** The same queries as in css/. Upright, a menu comes from below instead of at the side. */
const UPRIGHT = matchMedia('(max-width: 719px) and (orientation: portrait)');
const LOW = matchMedia('(max-height: 520px) and (orientation: landscape)');
const PORTRAIT = matchMedia('(orientation: portrait)'); // also tablets: the title screen is below the globe
const GAP = 12; // pixels around a menu
const ROOMY = 1200; // from here a small pop-up fits next to everything else
const NARROW = 480; // less than this beside a menu is not enough to play in

export class Layout {
  constructor(app) {
    this.app = app;
    /** A menu leaves little of the world. */
    this.cramped = false;
  }

  /** Menus are at the side, not at the bottom. */
  get wide() {
    return !UPRIGHT.matches;
  }

  /** After a menu opens, closes or grows, or the window changes. */
  update() {
    const { hud, input, panels, reveal: { el: card }, root, start, view } = this.app;
    const { innerWidth: width, innerHeight: height } = window;
    const { wide } = this, low = LOW.matches;
    const panel = panels.content?.crown ? null : panels.el, title = start.el; // one in the middle covers nothing
    const covered = { left: 0, right: 0, bottom: 0 };
    // you want to see who you talk with
    const beside = panels.content?.brief && panels.name !== 'talk' && width >= ROOMY;
    if (panel && wide && !beside) covered.right = panel.offsetWidth + GAP;
    root.style.setProperty('--covered', `${covered.right}px`);
    if (card) card.hidden = Boolean(panel) && (low || !wide); // a small screen shows one of the two
    if (panel && !wide) covered.bottom = panel.offsetHeight * 0.92;
    else if (card && wide && low) covered.left = card.offsetLeft + card.offsetWidth;
    else if (card) covered.bottom = card.offsetHeight * 0.9;
    else if (title.isConnected && !PORTRAIT.matches) covered.left = title.offsetLeft + title.offsetWidth;
    else if (title.isConnected) covered.bottom = Math.min(0.7 * height, height - start.top);
    view.rig.cover(covered);
    input.keepClear(!panel ? {} : wide ? { right: covered.right } : { bottom: panel.offsetHeight });
    this.cramped = Boolean(panel) && (!wide || width - covered.right < NARROW);
    hud.el.classList.toggle('open', Boolean(panel));
    hud.el.classList.toggle('cramped', this.cramped);
  }
}
