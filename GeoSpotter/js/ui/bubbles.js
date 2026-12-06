// Reward bubbles: items pop out of a stop (or a liberated place, or an observed animal),
// hover for a moment, then fly into the bag button by themselves (no tapping needed, like
// items from a Pokéstop). XP flies into the profile button. Pure DOM + Web Animations.
// Also the small physical feedback helpers: bump (a button pulses) and buzz (haptics).

import { svgIcon } from '../data/icons.js';

const $ = (id) => document.getElementById(id);
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Haptic tick (Android; iOS Safari has no vibrate). Browsers block it until the user has tapped the page. */
export const buzz = (pattern) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(pattern);

export class RewardBubbles {
  constructor() {
    this.layer = $('fx');
  }

  /**
   * @param {{x:number, y:number}} from  screen point (CSS px, viewport)
   * @param {{icon:string, color:string, count:number, target:'bag'|'profile', kind?:string}[]} bubbles
   * @returns {Promise<void>} resolves when the last bubble has landed
   */
  burst(from, bubbles) {
    if (!bubbles.length) return Promise.resolve();
    const quick = reduceMotion();
    const landings = bubbles.map((b, i) => {
      const el = document.createElement('div');
      el.className = `bubble${b.kind === 'xp' ? ' bubble-xp' : ''}`;
      el.style.setProperty('--c', b.color);
      el.innerHTML = `${b.kind === 'xp' ? '<b>XP</b>' : svgIcon(b.icon, { size: 26, color: b.color })}<span class="bubble-count">+${b.count}</span>`;
      el.style.left = `${from.x}px`;
      el.style.top = `${from.y}px`;
      this.layer.append(el);

      // Fan out above the source, then home in on the button.
      const n = bubbles.length;
      const angle = -Math.PI / 2 + (i - (n - 1) / 2) * 0.62;
      const dist = 78 + (i % 2) * 22;
      const ox = Math.cos(angle) * dist;
      const oy = Math.sin(angle) * dist;
      const target = $(b.target === 'profile' ? 'btn-profile' : 'btn-bag').getBoundingClientRect();
      const tx = target.left + target.width / 2 - from.x;
      const ty = target.top + target.height / 2 - from.y;
      const hold = quick ? 0 : 520 + i * 110;
      const anim = el.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
          { transform: `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px)) scale(1.12)`, opacity: 1, offset: 0.18 },
          { transform: `translate(calc(-50% + ${ox}px), calc(-50% + ${oy - 6}px)) scale(1)`, opacity: 1, offset: 0.55 },
          { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.35)`, opacity: 0.2 },
        ],
        { duration: quick ? 400 : 1250 + hold, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' }
      );
      return anim.finished
        .catch(() => {})
        .then(() => {
          el.remove();
          bump(b.target === 'profile' ? 'btn-profile' : 'btn-bag');
        });
    });
    return Promise.all(landings).then(() => {});
  }
}

export function bump(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}
