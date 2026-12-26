// What everything that lies over the map has in common: whether it's open, what the game does with its buttons, and the keyboard. Keys stay
// in here (they'd walk the demo player); Escape goes one step back.

export class Overlay {
  /** @param {string} id  its element (index.html) */
  constructor(id) {
    this.el = document.getElementById(id);
    this.handlers = {};
    this.el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') this.back();
      else this.key(e);
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** Register callbacks: each view says which ones it calls. */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  /** The X, or Escape. */
  back() {
    this.close();
  }

  /** Any other key. */
  key() {}
}
