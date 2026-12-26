// The library of species, for a person to check (tools/species.html): every species with its picture, where and when it lives, its two
// types and all its texts, and the pairs with why they are one. For one region, one kind or a word at a time, with a tick and a note for each. What you write stays in this
// browser until you copy it: one button makes a list of it, to give to whoever changes the data (js/data/wildlife/species/).
//
//   library()  everything there is to check, as plain data, from the game's own modules
//   review()   draws the page from that data and nothing else: it can't use anything outside itself, because "Save as one file" writes
//              it into a page of its own, with every picture in it

import { CONFIG } from '../js/config.js';
import { foodLabel, groupHas } from '../js/core/wildlife/groups.js';
import { homeHere, placesByContinent, regionsAt } from '../js/core/world/regions.js';
import { frameOf } from '../js/core/film/finish.js';
import { BONDS, PAIRS } from '../js/data/wildlife/pairs.js';
import { lengthRange, weightRange } from '../js/core/wildlife/size.js';
import { usualLook } from '../js/core/wildlife/skins.js';
import { CATALOG, CATALOG_VERSION } from '../js/data/wildlife/catalog.js';
import { svgIcon } from '../js/data/screens/icons.js';
import { REGIONS } from '../js/data/world/regions.js';
import { MEASURES, SPECIES_INFO, STATUS, THREATS } from '../js/data/wildlife/species-info.js';
import { CRAYONS, HUE_OF } from '../js/data/screens/theme.js';
import { APPROACHES, ROLES } from '../js/data/wildlife/types.js';
import { NOT_AT_HOME } from '../js/data/world/world-labels.js';
import { darkroom } from '../js/render/film/darkroom.js';

const { BIOMES, GROUPS, RARITY, ROLLS, SKINS } = CONFIG;
const PICTURE = 180; // pixels wide
const ORDER = Object.keys(GROUPS);
const each = (table, show) => Object.fromEntries(Object.entries(table).map(([id, x]) => [id, show(x)]));
const all = (list, of, every) => (list.length === of ? every : list.join(', '));

function library() {
  const named = (list) => list.map((id) => REGIONS[id].name).join(', ');
  const species = CATALOG.map((e) => {
    const i = SPECIES_INFO[e.id];
    return {
      id: e.id, name: e.name, sci: e.sci, group: e.group, role: e.role, approach: e.approach, rarity: e.rarity,
      homes: [
        ['Lives in', named(e.lives)], ['In winter in', named(e.winters)], ['Brought by people to', named(e.brought)],
        ['Now and then seen in', e.visits && `${named(e.visits.regions)} (${all(e.visits.seasons, 4, 'all year')})`],
      ].filter(([, where]) => where),
      when: [e.biomes.map((b) => BIOMES[b].label.toLowerCase()).join(', '), all(e.seasons, 4, 'all year') + (e.away.length ? `, but not in winter in ${named(e.away)}` : ''), all(e.time, 3, 'day and night'), e.weather && `more in ${e.weather.join(', ')}`].filter(Boolean),
      facts: [e.fact, ...i.facts],
      more: [
        [MEASURES[i.size[0]], lengthRange(i.size.slice(1))], ['Weight', i.weight && weightRange(i.weight)], ['Lives for', i.life], [foodLabel(GROUPS, e), i.food], [groupHas(GROUPS, e, 'farmed') ? 'At a sanctuary' : 'Where to look', i.spot], ['Family', i.family],
        ['In the wild', i.status ? `${STATUS[i.status]} (${i.status})` : 'no status given'],
        ['Why', i.threats?.map((t) => THREATS[t].text).join(' ')],
      ].filter(([, text]) => text),
    };
  });
  const usual = (a, b) => a.rarity - b.rarity || ORDER.indexOf(a.group) - ORDER.indexOf(b.group);
  const place = (id) => {
    const { name, ring, at, shapes } = REGIONS[id];
    const here = regionsAt(...at, REGIONS);
    const homes = CATALOG.map((e) => [e, homeHere(e, here)]).filter(([, home]) => home);
    const section = (title, test) => ({ title, ids: homes.filter(([, home]) => test(home)).map(([e]) => e).sort(usual).map((e) => e.id) });
    const athome = ({ how }) => how === 'lives' || how === 'winters';
    return {
      id, name, ring, shapes,
      sections: [...here.map((r) => section(REGIONS[r.id].name, (home) => athome(home) && home.region === r.id)), ...['brought', 'visits'].map((how) => section(NOT_AT_HOME[how], (home) => home.how === how))].filter((s) => s.ids.length),
    };
  };
  return {
    version: CATALOG_VERSION,
    species,
    pairs: PAIRS.map(({ id, a, b, bond, title, why }) => ({ id, a, b, bond, name: title, why })),
    bonds: each(BONDS, (b) => ({ label: b.name, color: CRAYONS[b.hue].deep, about: b.text, svg: svgIcon(b.icon, { size: 17 }) })),
    continents: placesByContinent(REGIONS).map((c) => ({ name: REGIONS[c.id].name, places: c.places.map(place) })),
    groups: each(GROUPS, (g) => ({ label: g.label, svg: svgIcon(g.icon, { size: 20 }) })),
    roles: Object.fromEntries(Object.entries(ROLES).map(([id, r]) => [id, { label: r.label, color: CRAYONS[HUE_OF.role[id]].deep, about: r.does, svg: svgIcon(r.icon, { size: 17 }) }])),
    approaches: each(APPROACHES, (a) => ({ label: a.mode, about: a.tip, svg: svgIcon(a.icon, { size: 17 }) })),
    rarity: RARITY,
  };
}

/** The species as it's in the collection: its usual look, on its own film. */
function picture(id) {
  const n = CATALOG.findIndex((e) => e.id === id);
  const print = { ...frameOf(CATALOG[n], usualLook(SKINS), {}, { rules: ROLLS, groups: GROUPS }), number: n + 1 };
  return darkroom().still(print, { wide: PICTURE, page: '#15110f', words: true }).toDataURL('image/webp', 0.72);
}

/**
 * The page. Everything it needs is in what it's given.
 * @param {object} data  library(); with `pictures` (species id → address) when they're in the file
 * @param {(id:string) => string} [picture]  makes one, when they aren't
 */
function review(data, picture = (id) => data.pictures[id]) {
  const KEEP = 'geospotter-species-review'; // in the browser's storage: id of a species or a pair → {ok, note}
  const everything = [...data.species, ...data.pairs];
  const byId = new Map(everything.map((s) => [s.id, s]));
  const places = data.continents.flatMap((c) => c.places);
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(KEEP)) || {};
    } catch {
      return {};
    }
  })();
  const now = { place: '', group: '', show: '', find: '' };
  const $ = (id) => document.getElementById(id);
  const esc = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const chip = ({ label, color = 'var(--ink-2)', about, svg }) => `<span class="chip" style="--c:${color}" title="${esc(about)}">${svg}${esc(label)}</span>`;

  document.body.innerHTML = `
    <header>
      <h1>Every species in GeoSpotter</h1>
      <p>Pick where you are, on the map or in the list, and check what lives there. A tick means it's right. Write down what isn't, then copy your notes.</p>
      <svg id="map" viewBox="-180 -84 360 142" role="img" aria-label="The regions of the world">${[2, 1].map((ring) => places.filter((p) => p.ring === ring).map((p) =>
        `<g data-place="${p.id}" class="ring-${ring}"><title>${esc(p.name)}</title>${p.shapes.map((shape) => `<polygon points="${shape.map(([lat, lng]) => `${lng},${-lat}`).join(' ')}" />`).join('')}</g>`).join('')).join('')}</svg>
      <div class="bar">
        <select id="place" aria-label="Where"><option value="">The whole world</option>${data.continents.map((c) => `<optgroup label="${esc(c.name)}">${c.places.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</optgroup>`).join('')}</select>
        <select id="group" aria-label="Which kind"><option value="">Every kind</option>${Object.entries(data.groups).map(([id, g]) => `<option value="${id}">${esc(g.label)}</option>`).join('')}<option value="pairs">Pairs</option></select>
        <select id="show" aria-label="Which ones"><option value="">Checked or not</option><option value="todo">Not checked yet</option><option value="note">With a note</option></select>
        <input id="find" type="search" placeholder="A name or a word" aria-label="Find" />
      </div>
    </header>
    <main id="list"></main>
    <footer><textarea id="text" rows="9" readonly hidden aria-label="Your notes, to copy"></textarea><span id="far"></span><button type="button" id="copy">Copy my notes</button></footer>`;

  const image = (id) => `<img alt="" width="100" height="126" data-picture="${id}" />`;
  const card = (id) => {
    const s = byId.get(id);
    const { ok, note = '' } = saved[id] || {};
    const check = `<label class="tick"><input type="checkbox"${ok ? ' checked' : ''} />Checked</label>
      <textarea rows="1" placeholder="What should change?" aria-label="A note about ${esc(s.name)}">${esc(note)}</textarea>`;
    if (s.bond) {
      return `<article data-id="${id}" class="pair${ok ? ' ok' : ''}">${image(s.a)}${image(s.b)}
      <div><h3>${esc(s.name)}</h3><p>${esc(byId.get(s.a).name)} & ${esc(byId.get(s.b).name)}</p><p>${chip(data.bonds[s.bond])}</p></div>
      <p>${esc(s.why)}</p>${check}</article>`;
    }
    return `<article data-id="${id}"${ok ? ' class="ok"' : ''}>${image(id)}
      <div>
        <h3>${esc(s.name)}</h3>
        <p class="sci"><i>${esc(s.sci)}</i> · ${esc(data.rarity[s.rarity].toLowerCase())}</p>
        <p>${chip(data.roles[s.role])}${chip(data.approaches[s.approach])}</p>
      </div>
      <ul>${s.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <dl>${[...s.homes, ['When', s.when.join(' · ')], ...s.more].map(([k, text]) => `<dt>${esc(k)}</dt><dd>${esc(text)}</dd>`).join('')}</dl>
      ${check}
    </article>`;
  };

  const fits = (id) => {
    const s = byId.get(id);
    const { ok, note } = saved[id] || {};
    if ((now.group && (s.group || 'pairs') !== now.group) || (now.show === 'todo' && ok) || (now.show === 'note' && !note)) return false;
    const words = s.bond ? [s.name, byId.get(s.a).name, byId.get(s.b).name, s.why] : [s.name, s.sci, ...s.facts, ...s.more.flat()];
    return !now.find || words.join(' ').toLowerCase().includes(now.find.toLowerCase());
  };

  const far = () => {
    const done = Object.values(saved).filter((s) => s.ok).length;
    const notes = Object.values(saved).filter((s) => s.note).length;
    $('far').textContent = `${done} of ${everything.length} checked${notes ? `, ${notes} ${notes === 1 ? 'note' : 'notes'}` : ''}`;
    $('copy').disabled = !done && !notes;
  };

  const seen = new IntersectionObserver((items) => {
    for (const { isIntersecting, target } of items) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      setTimeout(() => (target.src = picture(target.dataset.picture)));
    }
  }, { rootMargin: '400px' });

  function draw() {
    const place = places.find((p) => p.id === now.place);
    const species = place ? place.sections : Object.entries(data.groups).map(([id, g]) => ({ title: g.label, ids: data.species.filter((s) => s.group === id).map((s) => s.id) }));
    const here = new Set(species.flatMap((s) => s.ids));
    const sections = [...species, { title: 'Pairs', ids: data.pairs.filter((p) => here.has(p.a) && here.has(p.b)).map((p) => p.id) }];
    const shown = sections.map((s) => ({ ...s, ids: s.ids.filter(fits) })).filter((s) => s.ids.length);
    $('list').innerHTML = shown.map((s) => `<section><h2>${esc(s.title)} <span>${s.ids.length}</span></h2><div class="cards">${s.ids.map(card).join('')}</div></section>`).join('') || '<p class="none">Nothing like that here.</p>';
    for (const img of $('list').querySelectorAll('img')) seen.observe(img);
    for (const g of $('map').children) g.classList.toggle('picked', g.dataset.place === now.place);
    $('place').value = now.place;
    far();
  }

  const keep = (id, change) => {
    saved[id] = { ...saved[id], ...change };
    if (!saved[id].ok && !saved[id].note) delete saved[id];
    try {
      localStorage.setItem(KEEP, JSON.stringify(saved));
    } catch {
      // no room, or a file that may not keep anything: it's still on the page
    }
    far();
  };
  for (const id of ['place', 'group', 'show', 'find']) {
    $(id).addEventListener('input', (e) => {
      now[id] = e.target.value.trim();
      draw();
    });
  }
  $('map').addEventListener('click', (e) => {
    const id = e.target.closest('g')?.dataset.place || '';
    now.place = id === now.place ? '' : id;
    draw();
  });
  $('list').addEventListener('input', (e) => {
    const one = e.target.closest('article');
    if (e.target.type === 'checkbox') {
      one.classList.toggle('ok', e.target.checked);
      keep(one.dataset.id, { ok: e.target.checked });
    } else keep(one.dataset.id, { note: e.target.value.trim() });
  });
  $('copy').addEventListener('click', async () => {
    const lines = everything.filter((s) => saved[s.id]?.note).map((s) => `- ${s.id} (${s.name}): ${saved[s.id].note}`);
    const right = everything.filter((s) => saved[s.id]?.ok).map((s) => s.id);
    const text = `GeoSpotter species review, catalogue version ${data.version}\n\nWhat should change:\n${lines.join('\n') || '- nothing'}\n\nChecked and right (${right.length}): ${right.join(' ') || 'none yet'}\n`;
    try {
      await navigator.clipboard.writeText(text);
      $('copy').textContent = 'Copied';
    } catch {
      // the browser won't: here it is, selected, to copy by hand
      $('text').hidden = false;
      $('text').value = text;
      $('text').select();
    }
    setTimeout(() => ($('copy').textContent = 'Copy my notes'), 1500);
  });
  $('text').addEventListener('blur', () => ($('text').hidden = true));
  draw();
}

// --- the page, and a copy of it as one file --------------------------------------------------------------------

const data = library();
review(data, picture);

/** The whole library as one file that needs nothing else: this page's style, review() and what it draws, with the pictures. */
export async function asOneFile(told = () => {}) {
  const pictures = {};
  for (const [i, { id }] of data.species.entries()) {
    pictures[id] = picture(id);
    if (i % 20) continue;
    told(i / data.species.length);
    await new Promise((resolve) => setTimeout(resolve)); // the page keeps moving
  }
  const words = JSON.stringify({ ...data, pictures }).replaceAll('<', '\\u003c');
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1" />\n<title>${document.title}</title>\n<style>${document.querySelector('style').textContent}</style>\n</head>\n<body>\n<script>\n(${review})(${words});\n</script>\n</body>\n</html>\n`;
}

const save = Object.assign(document.createElement('button'), { type: 'button', className: 'quiet', textContent: 'Save as one file' });
save.addEventListener('click', async () => {
  save.disabled = true;
  const file = new Blob([await asOneFile((share) => (save.textContent = `${Math.round(share * 100)} %`))], { type: 'text/html' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: 'geospotter-species.html' });
  link.click();
  URL.revokeObjectURL(link.href);
  Object.assign(save, { disabled: false, textContent: 'Save as one file' });
});
document.querySelector('footer').append(save);
