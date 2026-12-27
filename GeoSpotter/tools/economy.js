// How much of everything six kinds of players find and use in 12 weeks, counted with the game's own rules. Run it when you change what something pays or
// costs, and bring the table in docs/GAME-STATE.md up to date:
//
//   cd GeoSpotter && /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tools/economy.js [-- regular]
//
// With a player's name: also where everything comes from. Not counted: what pairs and spare frames of lost rolls pay.
// Who plays here buys a meal a day for who needs one, and film when there's too little for the animals of a wild corner (FILM_KEPT); the rest of their pollen is
// for those corners.

const { CONFIG: C } = await import('../js/config.js');
const { CATALOG } = await import('../js/data/wildlife/catalog.js');
const { REGIONS } = await import('../js/data/world/regions.js');
const { Inventory, rollDrops, usableAt } = await import('../js/core/progress/inventory.js');
const { Progress, levelGift } = await import('../js/core/progress/progress.js');
const { Movement, markerDrops } = await import('../js/core/walking/movement.js');
const { patientFor, releaseRewards, rescueHappens, takeIn } = await import('../js/core/care/rescue.js');
const { isWell } = await import('../js/core/care/care.js');
const { takeDrops } = await import('../js/core/places/places.js');
const { bonusesFor, chanceOf, photoRewards, shotOf, windowOf } = await import('../js/core/photo/photo.js');
const { shynessOf } = await import('../js/core/wildlife/shyness.js');
const { homeNow, weightOf } = await import('../js/core/wildlife/habitat.js');
const { regionsAt } = await import('../js/core/world/regions.js');
const { isStill } = await import('../js/core/wildlife/groups.js');
const { pickWeighted } = await import('../js/core/base/hash.js');

const { print } = globalThis; // JavaScriptCore's own

// Who plays, in a week: km, days out, stops visited (boxes: share of them that are film boxes), photos taken, animals freed, areas cleared; circles: share of
// the photos drawn.
const PLAYERS = {
  remote: { km: 5, days: 4, stops: 1, boxes: 1, photos: 30, rescues: 0, clears: 0, circles: 0.3 },
  village: { km: 8, days: 4, stops: 8, boxes: 0.8, photos: 30, rescues: 2, clears: 0, circles: 0.3 },
  country: { km: 15, days: 5, stops: 10, boxes: 0.8, photos: 40, rescues: 4, clears: 0.2, circles: 0.6 },
  casual: { km: 5, days: 3, stops: 10, boxes: 0.4, photos: 15, rescues: 2, clears: 0.3, circles: 0.3 },
  regular: { km: 15, days: 5, stops: 25, boxes: 0.4, photos: 40, rescues: 6, clears: 1.5, circles: 0.6 },
  keen: { km: 40, days: 7, stops: 60, boxes: 0.4, photos: 110, rescues: 16, clears: 4, circles: 0.8 },
};
const STOPS = { green: 40, water: 14, forest: 10, wild: 6, vegan: 8, fountain: 14, sanctuary: 2, exploitation: 6 }; // how common they are
const RESCUES = { captivity: 2, farm: 2, truck: 10, snare: 6 };
const BIOMES = { park: 60, urban: 24, forest: 8, water: 8 };
const LIGHT = { day: 70, twilight: 18, night: 12 };
const SEASON = 'spring';
const REGIONS_HERE = regionsAt(51.53, -0.16, REGIONS); // London
const FILM_KEPT = 8;

let state = 1;
const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
const between = (a, b) => a + rand() * (b - a);
const oneOf = (weights) => pickWeighted(Object.keys(weights), Object.values(weights), rand());
/** How many of something that happens n times on average. */
function some(n) {
  let count = 0;
  for (let p = rand(); p > Math.exp(-n); p *= rand()) count++;
  return count;
}

const pools = {};
/** Who you meet here and now: the odds of the map (core/wildlife/spawns.js), without its empty spots. */
function meet(biome, daylight) {
  const pool = (pools[biome + daylight] ??= CATALOG.filter((e) => e.biomes.includes(biome))
    .map((entry) => ({ entry, home: homeNow(entry, { regions: REGIONS_HERE, season: SEASON, daylight }) }))
    .filter(({ home }) => home && home.how !== 'visits')
    .map(({ entry, home }) => ({ entry, weight: weightOf(entry, home.ring, C.SPAWNS), still: isStill(C.GROUPS, entry) })));
  const still = rand() < C.SPAWNS.STILL.SHARE;
  const those = pool.filter((x) => x.still === still);
  return pickWeighted(those.map((x) => x.entry), those.map((x) => x.weight), rand());
}

/** Plays so many weeks. Returns for each what came in, what it came from, what was lost (a full bag) and used, and what's left. */
function play(player, weeks) {
  state = 777;
  let now = new Date(2026, 3, 6, 10).getTime();
  const bag = new Inventory({ items: C.ITEMS });
  const progress = new Progress({ kinds: C.POI_KINDS, cooldownMs: C.GAME.VISIT_COOLDOWN_MS });
  const movement = new Movement({ rules: C.MOVEMENT, now: new Date(now) });
  const { care } = movement;
  const met = new Set();
  let week;
  let places = 0;

  const count = (table, id, n) => (table[id] = (table[id] || 0) + n);
  const pay = (items, from, gift = false) => {
    const usable = usableAt(progress.level, items, C.ITEMS);
    const got = bag.add(usable, gift);
    const spare = (got.pollen || 0) - (usable.pollen || 0);
    if (spare) count((week.from.pollen ??= {}), 'what didn’t fit', spare);
    for (const [id, n] of Object.entries(usable)) {
      if (!n) continue;
      count(week.in, id, id === 'pollen' ? n : got[id] || 0);
      if (id !== 'pollen') count(week.lost, id, n - (got[id] || 0));
      count((week.from[id] ??= {}), from, n);
    }
  };
  const buy = (id) => {
    const { count: n, pollen } = C.ITEMS[id].price;
    if (!bag.buy(id, progress.level)) return false;
    count(week.bought, id, n);
    count((week.from[id] ??= {}), 'shop', n);
    count(week.used, 'pollen', pollen);
    return true;
  };
  const use = (id, n = 1) => bag.use(id, n) && count(week.used, id, n);
  progress.on('level', ({ level }) => pay(levelGift(level, C.LEVEL_GIFTS), 'levels', true));
  movement.on('marker', ({ km }) => pay(markerDrops(km, C.MOVEMENT), 'signposts'));
  movement.on('weekly', ({ km }) => pay(C.MOVEMENT.WEEKLY_REWARDS[km], 'weekly goals', true));
  movement.on('gift', () => pay(rollDrops(C.MOVEMENT.BUDDY.GIFT_DROPS, rand), 'buddy'));
  movement.setBuddy('buddy', new Date(now));

  const takeCare = (source, kind, placeId) => {
    const entry = patientFor({ catalog: CATALOG, regions: REGIONS_HERE, groups: C.GROUPS, spawns: C.SPAWNS, source, from: kind, placeId, rand });
    const { patient, xp } = takeIn(care, entry, { source, placeId, now: new Date(now) });
    count(week, patient ? 'admitted' : 'turnedAway', 1);
    if (xp) progress.grant(null, xp, 'rescued', now);
  };

  const photograph = ({ guest = false } = {}) => {
    const biome = oneOf(BIOMES);
    const daylight = oneOf(LIGHT);
    const entry = meet(biome, daylight);
    const plant = isStill(C.GROUPS, entry);
    const { rarity } = entry;
    const shy = plant ? 1 : shynessOf('economy', `${rand()}`, { biome, level: progress.level }, C.SHYNESS);
    let scented = false;
    for (let tries = 0; tries < 9; tries++) {
      const it = { rarity, shy, plant, nervous: between(0.05, 0.5), calm: 1, daylight, light: rand() < 0.4, moment: rand() < 0.35, tries };
      const chance = (id, sure = 1) => chanceOf({ ...it, scented, film: C.ITEMS[id].film, sure }, C.SNAP);
      if (!plant && !tries && chance('film') < 0.5) scented = !!use('scent');
      // The slowest film that's sure enough, or what's left.
      const film = [bag.films.find((id) => plant || chance(id) >= 0.6) ?? 'film3200', 'film800', 'film', 'film3200'].find((id) => bag.count(id));
      if (!film) return void count(week, 'withoutFilm', 1);
      use(film);
      const circle = rand() < player.circles ? Math.min(0.99, Math.max(0.4, 0.78 + (rand() + rand() - 1) * 0.22)) : null;
      const window = windowOf(rarity, plant, C.SNAP);
      const shot = shotOf(Math.abs(between(-1, 1) * rand()) * window * 1.25, window, { plant, circle }, C.SNAP);
      if (!shot.tier || rand() >= chance(film, shot.sure)) continue;
      const bonuses = bonusesFor({ ease: it.nervous < C.SNAP.NERVOUS.METER[0], moment: it.moment, zoom: between(0.2, 1), light: it.light, circle, beat: shot.beat }, plant, C.SNAP);
      const { xp, items } = photoRewards({ rarity, shy, first: !met.has(entry.id), plant, guest, tier: shot.tier, bonuses, film }, C);
      met.add(entry.id);
      count(week, 'photos', 1);
      pay(items, 'photos');
      progress.grant(null, xp, 'observed', now);
      return;
    }
  };

  const goTo = (kind) => {
    const place = { id: `place:${places++}`, kind };
    const rules = C.POI_KINDS[kind];
    const waits = rules.rescue === 'liberated' || (rules.rescue === 'sanctuary' && care.hasToday(place.id, new Date(now)));
    pay(rollDrops(takeDrops(kind, C.POI_KINDS, care, new Date(now)), rand), rules.rescue ? 'rescues' : rules.nature ? 'nature stops' : 'other stops');
    if (rules.alignment === 'bad') progress.act(place, now);
    else progress.visit(place, now);
    if (waits) takeCare(rules.rescue, rules, place.id);
  };
  const clearArea = () => {
    pay(rollDrops(C.CLEAR.DROPS, rand), 'clearing');
    progress.grant(null, C.CLEAR.XP, 'cleared', now);
    if (rescueHappens('cleared', C.MOVEMENT.CARE, rand)) takeCare('cleared', undefined, null);
  };
  const atHome = () => {
    while (use('roll'));
    if (!bag.count('meal') && care.data.patients.some((p) => !isWell(p))) buy('meal');
    for (let go = true; go; ) {
      go = false;
      for (const { uid, speciesId } of care.data.patients.filter(isWell)) {
        const { xp, items } = releaseRewards(CATALOG.find((e) => e.id === speciesId), C.MOVEMENT.CARE);
        care.release(uid, new Date(now));
        pay(items, 'letting go');
        progress.grant(null, xp, 'released', now);
      }
      for (const patient of care.data.patients) if (!isWell(patient) && use('meal')) go = !!care.feed(patient.uid, new Date(now)) || go;
    }
  };

  const rows = [];
  for (let w = 1; w <= weeks; w++) {
    week = { in: {}, lost: {}, bought: {}, from: {}, used: {}, photos: 0, withoutFilm: 0, corners: 0, admitted: 0, turnedAway: 0 };
    for (let day = 0; day < player.days; day++) {
      now += (7 / player.days) * 864e5;
      const today = [
        ...Array(Math.round((player.km / player.days) * 10)).fill(() => movement.credit(100, { band: 'walk', biome: rand() < 0.4 ? 'park' : 'urban', buddy: { rarity: 1, favourite: 'park' } }, new Date(now))),
        ...Array(some(player.stops / player.days)).fill(() => goTo(rand() < player.boxes ? 'box' : oneOf(STOPS))),
        ...Array(some(player.photos / player.days)).fill(() => photograph()),
        ...Array(some(player.rescues / player.days)).fill(() => goTo(oneOf(RESCUES))),
        ...Array(some(player.clears / player.days)).fill(clearArea),
      ].map((what) => [rand(), what]).sort((a, b) => a[0] - b[0]);
      for (const [, what] of today) {
        now += 60e3;
        what();
        while (bag.filmTotal < FILM_KEPT && buy('film'));
        if (bag.filmTotal < FILM_KEPT || !use('pollen', C.CORNER.POLLEN)) continue;
        week.corners++;
        for (let i = 0; i < Math.min(5, player.photos / 8); i++) photograph({ guest: true });
      }
      atHome();
    }
    rows.push({ ...week, left: { ...bag.counts }, level: progress.level, hearts: movement.buddyBond.hearts, inCare: care.data.patients.length });
  }
  return rows;
}

const FILMS = Object.keys(C.ITEMS).filter((id) => C.ITEMS[id].film);
const COLUMNS = ['film: found', 'too many', 'bought', 'used', 'out of it', 'meals: found', 'too many', 'bought', 'used', 'scents: found', 'too many', 'used', 'pollen', 'corners', 'rolls', 'taken in', 'no room', 'level 1', '4', '12 weeks', 'hearts'];
const [only] = globalThis.arguments ?? [];
print(`A week, on average\n${''.padEnd(9)}${COLUMNS.map((c) => c.padStart(Math.max(9, c.length + 1))).join('')}`);
for (const [name, player] of Object.entries(PLAYERS)) {
  if (only && only !== name) continue;
  const rows = play(player, 12);
  const mean = (of) => rows.reduce((n, row) => n + of(row), 0) / rows.length;
  const items = (ids, what) => what.map((k) => mean((row) => ids.reduce((n, id) => n + (row[k][id] || 0), 0)));
  const cells = [
    ...items(FILMS, ['in', 'lost', 'bought', 'used']), mean((r) => r.withoutFilm), ...items(['meal'], ['in', 'lost', 'bought', 'used']), ...items(['scent'], ['in', 'lost', 'used']),
    ...items(['pollen'], ['in']), mean((r) => r.corners), ...items(['roll'], ['used']), mean((r) => r.admitted), mean((r) => r.turnedAway), rows[0].level, rows[3].level, rows[11].level, rows[11].hearts,
  ];
  print(name.padEnd(9) + cells.map((n, i) => String(Number(n.toFixed(n < 10 ? 1 : 0))).padStart(Math.max(9, COLUMNS[i].length + 1))).join(''));
  if (!only) continue;
  for (const id of Object.keys(C.ITEMS)) {
    const from = {};
    for (const row of rows) for (const [source, n] of Object.entries(row.from[id] ?? {})) from[source] = (from[source] || 0) + n / rows.length;
    print(`${C.ITEMS[id].label}: ${Object.entries(from).sort((a, b) => b[1] - a[1]).map(([source, n]) => `${source} ${n.toFixed(1)}`).join(' · ')}`);
  }
}
