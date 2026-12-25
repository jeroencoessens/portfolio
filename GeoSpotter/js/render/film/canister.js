// The canister the film comes out of. It lies on its side at the bottom of the screen with its felt lips up; its label has the
// colours of the place the roll was lost. Drawn flat, once: you never see another side of it.

import * as THREE from 'three';
import { WORDS } from '../../data/words.js';
import { palette } from './backdrop.js';
import { DISPLAY } from './layout.js';
import { spring, still } from './spring.js';

const W = 122; // of the picture, in hundredths of a frame
const H = 76;
const LIPS = 71; // how high the film comes out, from its bottom
const PX = 6;
const ABOVE = 0.1; // its middle lies this far above what has to stay free: the round X covers its bottom, not its label

function draw(place) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W * PX, height: H * PX });
  const g = canvas.getContext('2d');
  g.scale(PX, PX);
  const c = palette(place.biome, place.daylight);
  const box = (colour, x, y, w, h, r = 0) => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  box('#15110f', 7, 3, 108, 12, 3); // the lips
  box('#1b1716', 3, 7, 12, 65, 3.5);
  box('#1b1716', 107, 7, 12, 65, 3.5);
  g.save();
  g.beginPath();
  g.rect(11, 9, 100, 61);
  g.clip();
  box(c.top, 11, 9, 100, 61);
  g.fillStyle = c.sun;
  g.beginPath();
  g.arc(92, 50, 26, 0, 7);
  g.fill();
  [c.far, c.mid, c.near].forEach((colour, i) => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(11, 80);
    for (let x = 11; x <= 111; x += 4) g.lineTo(x, 50 + i * 7 + Math.sin(x * 0.07 + i * 2.1) * 5 - (x - 11) * 0.05);
    g.lineTo(111, 80);
    g.fill();
  });
  g.fillStyle = '#ffffff';
  g.font = `800 11.5px ${DISPLAY}`;
  g.fillText(WORDS.print.brand, 17, 32);
  g.font = '700 5px system-ui, sans-serif';
  g.fillText(place.name, 17, 40);
  g.restore();
  // A cylinder: lit from above.
  const round = g.createLinearGradient(0, 7, 0, 72);
  for (const [at, colour] of [[0, 'rgba(0,0,0,0.6)'], [0.14, 'rgba(0,0,0,0.12)'], [0.25, 'rgba(255,255,255,0.5)'], [0.36, 'rgba(255,255,255,0.06)'], [0.62, 'rgba(0,0,0,0.12)'], [1, 'rgba(0,0,0,0.72)']]) round.addColorStop(at, colour);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = round;
  g.fillRect(0, 0, W, H);
  return canvas;
}

export class Canister {
  /** @param {object} place  one of CONFIG.ROLLS.PLACES: its name and its colours are on the label */
  constructor(stage, place) {
    this.stage = stage;
    this.texture = new THREE.CanvasTexture(draw(place));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W / 100, H / 100), new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthTest: false }));
    this.mesh.renderOrder = 5; // the film comes out behind its lips
    this.mesh.position.z = 0.05;
    this.y = still();
    stage.scene.add(this.mesh);
    stage.movers.add(this);
  }

  /** Where it lies: at the bottom of the screen. */
  get home() {
    return -this.stage.h / 2 + this.stage.foot + ABOVE;
  }

  /** Where the film comes out of it then. */
  get slot() {
    return this.home + (LIPS - H / 2) / 100;
  }

  /** Down to where it lies. */
  drop() {
    this.lies = true;
  }

  update(dt) {
    if (this.lies) this.y.to = this.home;
    const moved = spring(this.y, dt, 9, 0.72);
    this.mesh.position.y = this.y.x;
    if (this.leaving && this.y.x < -this.stage.h) this.dispose();
    return moved;
  }

  leave() {
    this.lies = false;
    this.leaving = true;
    this.y.to = -this.stage.h * 1.2;
  }

  dispose() {
    this.stage.movers.delete(this);
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.texture.dispose();
  }
}
