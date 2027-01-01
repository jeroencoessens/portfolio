/** Animals, wild places, photos and film rolls. */
import { WILD } from '../../js/config/buildings.js';
import { levelOf } from '../../js/config/levels.js';
import { CLIMATES, DAY } from '../../js/config/look.js';
import { FIRST, FRAMES, HELLO, LANDS, MOMENTS } from '../../js/config/photos.js';
import { REGIONS } from '../../js/config/regions.js';
import { ICONS } from '../../js/ui/kit/icons.js';
import { equal, near, ok, LAND_REGIONS, standard, newGame, dailyGame, saved, reopened, freeSite } from '../kit.js';

export const tests = [
  ['Wildlife is spotted by freeing and photographed after building', () => {
    const g = newGame();
    equal(g.wildlife.regionOf(g.tutorial.home).region.id, 'europe', 'start region');
    const area = g.wildlife.regionOf(g.tutorial.home);
    for (let i = 0; i < 400; i++) g.wildlife.onFreed(g.tutorial.home);
    equal(area.spotted.size, area.species.length, 'all species show up in the end');
    g.econ.wildlife.photoChance.FOREST = 1;
    let photos = 0;
    g.on('photo', () => photos++);
    g.wildlife.onBuilt(g.tutorial.home, 'FOREST');
    ok(g.wildlife.subject && g.isOpen(g.wildlife.subject.tile), 'an animal waits on a free tile');
    ok(g.wildlife.photograph() && photos === 1 && area.photographed.size === 1, 'photo');
    g.wildlife.onBuilt(g.tutorial.home, 'FOREST');
    for (let i = 0; i < 26 * 20; i++) g.wildlife.update(0.05);
    equal(photos, 2, 'the photo is taken automatically after 25 seconds');
    for (const r of REGIONS.filter((x) => x.land)) {
      ok(g.wildlife.regions.get(r.id).species.length >= 6, `${r.name} has too few species`);
    }
  }],

  ['Wild places grow in real time, then an animal waits for its photo', () => {
    const { g, later } = dailyGame();
    const forecast = newGame();
    ok(!forecast.buildings.options(freeSite(forecast)).some((o) => o.type in WILD), 'the forecast plays without them');
    let grown = 0;
    g.on('grown', () => grown++);
    const [a, b, c] = [freeSite(g), freeSite(g), freeSite(g)];
    ok(g.buildings.build(a, 'MEADOW', 'SIGNUPS') && g.buildings.build(b, 'WOODLAND', 'SIGNUPS'), 'two places');
    equal(g.resources.SIGNUPS, 10000 - 25 - 200, 'the price');
    ok(!g.buildings.build(c, 'THICKET', 'SIGNUPS'), 'no room for a third');
    near(g.wild.left(g.wild.places.get(a)), 120, 0.1, 'the first meadow is quick');
    later(1 / 60);
    near(g.wild.progress(a), 0.5, 0.01, 'halfway');
    equal([grown, g.wild.photograph(a)], [0, false], 'nobody there yet');
    later(1 / 60);
    equal(grown, 1, 'grown');
    const { guest } = g.wild.places.get(a);
    equal(guest.rarity, 'common', 'a meadow brings a common animal');
    later(500);
    ok(g.wild.places.get(a).guest === guest, 'it waits');
    equal([grown, g.wild.places.get(b).guest.rarity], [2, 'rare'], 'a woodland brings a rare one');
    const { SIGNUPS, PITY } = g.resources;
    ok(g.wild.photograph(a) && !g.wild.photograph(a), 'one photo');
    equal([g.resources.SIGNUPS - SIGNUPS, g.resources.PITY - PITY], [g.income.worth(5), 10], 'the reward');
    ok(g.wildlife.regionOf(a).photographed.has(guest.id), 'in the codex');
    equal([g.buildings.typeAt(a), g.wild.progress(a)], ['MEADOW', 1], 'the place stays wild');
    equal(g.wild.room, 1, 'and makes room');
  }],

  ['Wild places bring new animals first, and you get room for more', () => {
    const { g, later } = dailyGame();
    const seen = new Set();
    for (let day = 0; day < 6; day++) {
      const t = freeSite(g);
      ok(g.buildings.build(t, 'WOODLAND', 'SIGNUPS'), `day ${day + 1}`);
      equal(g.wild.limit, day < 2 ? 2 : 3, `room on day ${day + 1}`);
      later(24);
      seen.add(g.wild.places.get(t).guest.id);
      g.wild.photograph(t);
    }
    equal([seen.size, g.days.count, g.wild.limit], [6, 7, 4], 'different animals, days and room');
    g.supporter = true;
    const again = reopened(g);
    equal([g.wild.limit, again.wild.limit], [6, 6], 'a supporter has more, also after loading');
  }],

  ['Every moment has a look and a light, and every region its land', () => {
    const parts = DAY.map(({ light }) => light), { [HELLO]: hello, ...film } = MOMENTS;
    for (const { icon, name, light } of Object.values(MOMENTS)) {
      ok(icon in ICONS && name && (!light || parts.includes(light)), name);
    }
    ok(hello && FIRST in film && Object.values(film).every(({ foil, roll }) => foil && roll), 'what is on film');
    equal(Object.keys(LANDS).sort(), LAND_REGIONS);
    ok(Object.values(LANDS).every((land) => land in CLIMATES));
  }],

  ['An animal says hello first, and with film rolls it shows you more', () => {
    const { g } = dailyGame(standard()), { levels, rolls, wildlife } = g;
    const area = wildlife.regionOf(g.tutorial.home), [fox] = area.species, ids = Object.keys(MOMENTS);
    const acts = () => [...new Set(ids.map((_, i) => wildlife.act(area, fox, i)))].sort();
    const lit = (light) => ids.filter((m) => [undefined, light].includes(MOMENTS[m].light));
    levels.skipTo(levelOf('rolls') - 1);
    wildlife.take(area, fox, HELLO);
    const animals = wildlife.areas.flatMap((one) => one.species).length;
    equal([rolls.on, acts(), wildlife.totals().all], [false, [HELLO], animals], 'before');
    wildlife.regions.get(area.region.id).photographed.clear();
    levels.skipTo(levelOf('rolls'));
    equal([acts(), wildlife.totals().all], [[HELLO], animals * ids.length], 'who you do not know');

    const taken = [];
    g.on('photo', ({ moment, isNew, first }) => taken.push([moment, isNew, first]));
    const visit = () => {
      wildlife.onBuilt(g.here, 'FOREST', fox);
      wildlife.photograph();
      return taken.at(-1);
    };
    g.light = 'day';
    equal(visit(), [HELLO, true, true]);
    for (const _ of lit('day').slice(1)) ok(visit()[1] && !taken.at(-1)[2], 'always something new');
    equal(taken.map(([m]) => m).sort(), lit('day').sort(), 'everything by day');
    equal(visit(), [HELLO, false, false], 'until there is no more');
    g.light = 'night';
    equal(visit(), ['NIGHT', true, false], 'in another light');

    const again = (data) => reopened(g, { wildlife: data }).wildlife.totals(), kept = again(saved(g).wildlife);
    equal([kept.photos, kept.met], [ids.length - 1, 1], 'after loading');
    equal(again({ europe: { s: [fox.id, 'wolf'], p: [fox.id] } }).photos, 1, 'one each from before');
    const broken = { europe: { p: [fox.id, 'gone'], m: { [fox.id]: ['FLY', 'YAWN', 3], gone: ['YAWN'] } } };
    equal([again(broken).photos, again({ europe: { p: [fox.id], m: 'x' } }).photos], [1, 1], 'damaged');
  }],

  ['Who likes what you built comes first, and before anybody else who you did not meet', () => {
    const { g } = dailyGame(standard()), { levels, wildlife } = g, { home } = g.tutorial;
    levels.skipTo(levelOf('photos'));
    const area = wildlife.regionOf(home);
    for (const { id } of area.species) area.spotted.add(id);
    const visitor = (style) => {
      wildlife.subject = null;
      g.buildings.styleAt = () => style;
      wildlife.invite(60);
      return wildlife.subject.species;
    };
    for (const { id, likes: [style] } of area.species) {
      const fans = wildlife.fans(style, home);
      for (const fan of fans) {
        if (fan.id !== id) wildlife.take(area, fan, HELLO);
      }
      for (let i = 0; i < 5; i++) equal(visitor(style).id, id, style);
      area.photographed.clear();
    }
  }],

  ['You find film rolls while you free land, with new photos on each', () => {
    const { g } = dailyGame(standard()), { levels, resources, rolls, wildlife } = g, news = [];
    const { every, more, most, pity } = g.econ.rolls, home = wildlife.regionOf(g.tutorial.home);
    const { weights } = g.econ.wildlife, europe = home.region.id;
    for (const event of ['roll', 'rollopened']) g.on(event, ({ quiet }) => quiet || news.push(event));
    const free = (n) => {
      for (let i = 0; i < n; i++) g.emit('freed', { tile: g.tutorial.home, from: g.tutorial.home, amount: 1 });
    };
    free(every);
    equal(rolls.bag, [], 'not before its level');
    levels.skipTo(levelOf('rolls'));
    equal([rolls.bag, news], [[{ region: europe, moment: FIRST }], []], 'the first one is a gift');
    free(every - 1);
    equal([rolls.bag.length, rolls.left], [1, 1]);
    free(1);
    equal([rolls.bag.length, rolls.left, news.splice(0)], [2, every + more, ['roll']]);
    free(4 * every);
    equal([rolls.bag.length, rolls.left], [most, 1], 'there is room for a few');
    equal(new Set(rolls.bag.map(({ moment }) => moment)).size, most, 'each of them is different');
    free(1);
    const before = resources.PITY, had = wildlife.totals().photos;
    equal(rolls.open().photos.length, FRAMES);
    equal([resources.PITY - before, wildlife.totals().photos - had, rolls.bag.length], [pity, FRAMES, most - 1]);
    free(1);
    equal(rolls.bag.length, most, 'and the next one was waiting');

    const themes = new Set([FIRST]), here = () => wildlife.totals([home]);
    while (here().all - home.species.length - here().photos >= FRAMES) {
      const look = rolls.look(), { photos, roll: { moment, region } } = look;
      ok(region === europe && photos.length === FRAMES, 'from here');
      ok(photos.every((p) => p.moment !== HELLO && wildlife.isNew(home, p.id, p.moment)), 'always new');
      ok(!moment || photos.every((p) => p.moment === moment), 'one theme');
      ok(!moment || new Set(photos.map(({ id }) => id)).size === FRAMES, 'different animals');
      const rare = photos.map(({ id }) => weights[home.species.find((s) => s.id === id).rarity]);
      equal(rare, [...rare].sort((a, b) => b - a), 'the rarest one last');
      themes.add(moment);
      rolls.open(look);
      while (rolls.bag.length < most) free(1);
    }
    equal(themes.size, Object.keys(MOMENTS).length, 'every theme comes up, and a mix of what is left');
    ok(rolls.bag.some(({ region }) => region !== europe), 'then from somewhere else');
    equal([here().met, here().all - here().photos >= home.species.length], [0, true], 'you meet them yourself');
    equal(reopened(g).rolls.toSave(), rolls.toSave(), 'after loading');
  }],

  ['Every new day brings a film roll from far away', () => {
    const { g, later } = dailyGame(standard()), { levels, rolls, wildlife } = g;
    levels.skipTo(levelOf('rolls'));
    later(0);
    rolls.bag.length = 0;
    const home = wildlife.regionOf(g.tutorial.home).region.id, regions = new Set([home]);
    for (let day = 1; day < wildlife.areas.filter(({ region }) => region.land).length; day++) {
      later(24);
      equal(rolls.bag.length, 1);
      regions.add(rolls.open().region);
      equal(regions.size, day + 1, 'who you do not know yet');
    }
  }],

  ['Film rolls go on to the very last photo', () => {
    const { g } = dailyGame(standard()), { levels, rolls, wildlife } = g;
    levels.skipTo(levelOf('rolls'));
    const [last, ...others] = wildlife.areas.filter(({ region }) => region.land);
    for (const area of others) {
      for (const one of area.species) for (const m of wildlife.moments) wildlife.take(area, one, m);
    }
    let opened = 0;
    for (; rolls.add(last) || rolls.bag.length; opened++) ok(rolls.open().photos.length > 0, 'something on each');
    const film = last.species.length * (wildlife.moments.length - 1);
    equal([opened, rolls.room, rolls.look(), rolls.open()], [Math.ceil(film / FRAMES), 0, null, null]);
    equal(wildlife.totals().photos, wildlife.totals().all - last.species.length, 'all but who you have to meet');
  }],

  ['Film rolls from before had tasks, and now they have photos', () => {
    const { g } = dailyGame(standard()), { levels, wildlife } = g;
    const [fox, owl] = wildlife.regionOf(g.tutorial.home).species;
    const nothing = { bag: [], found: 0, opened: 0, searched: 0 };
    levels.skipTo(levelOf('rolls'));
    const load = (rolls, more) => reopened(g, { rolls, ...more });
    const old = load({ bag: 1, current: { region: 'europe', moment: 'YAWN', frames: [] }, developed: 4, searched: 2 }, {
      wildlife: { europe: { s: [fox.id, owl.id], p: [fox.id, owl.id], m: { [fox.id]: ['YAWN', 'SLEEP'] } } },
    });
    equal([old.rolls.bag.length, old.rolls.opened, old.rolls.found, old.rolls.searched], [2, 4, 4, 2]);
    equal([old.wildlife.totals().met, old.wildlife.totals().photos], [2, 4], 'you took them yourself');
    for (const bad of [undefined, 'x', [3], { bag: -1, found: 'y' }, { bag: [null, 3, { region: 'nowhere' }] }]) {
      equal(load(bad).rolls.toSave(), nothing, JSON.stringify(bad));
    }
    equal(load({ bag: [{ region: 'europe', moment: 'FLY' }] }).rolls.look().photos.length, FRAMES, 'a mix');
  }],
];
