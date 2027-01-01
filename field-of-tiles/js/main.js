/** Starts the game. */
import { App } from './app.js';
import { keepCopy } from './ui/device/browser.js';

const LONGEST = 0.05; // seconds the game moves on in one frame, also after a hiccup

/** The map of the Earth, as pixels. */
async function loadEarth() {
  const image = new Image();
  // Not image.decode(): that waits forever while the page is in a background tab.
  await new Promise((done, fail) => {
    image.onload = done;
    image.onerror = () => fail(new Error('assets/earth.jpg is missing'));
    image.src = 'assets/earth.jpg';
  });
  const { width, height } = image;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(image, 0, 0);
  return pen.getImageData(0, 0, width, height);
}

function run(app) {
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const passed = now - last;
    last = now;
    if (app.settings.quality === 'auto' && !document.hidden) app.pace.add(passed);
    app.frame(Math.min(LONGEST, Math.max(0, passed / 1000)));
  };
  requestAnimationFrame(frame);
}

const boot = document.getElementById('boot');
try {
  const app = new App(document.getElementById('ui'), document.getElementById('world'), await loadEarth());
  boot.remove();
  window.fieldOfTiles = app; // handy in the browser console
  run(app);
  keepCopy();
} catch (error) {
  console.error(error);
  boot.textContent = 'The planet could not be drawn. This game needs WebGL 2.';
}
