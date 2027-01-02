# Animal Escape, version 4

A dice game on little planets, made for a phone you hold upright. You are Pip, a pig who got out. You go back for the others: round the planet, into the sheds at night, and home again, until the farm closes and everybody is free. Then there is another planet.

Everybody you free goes to live in the sanctuary. That is a planet of its own, where you visit them and bring something to eat.

Versions 1, 2 and 3 are in [`../prototypes`](../prototypes/index.html). Version 4 keeps their idea (roll, hop round a planet, bring animals to safety) and is new in everything else.

There is nothing to install and no build step: edit a file, refresh the page.

## Run it

From this folder:

```bash
python3 -m http.server 8080
```

Open http://localhost:8080. The first time you need an internet connection, because three.js and the typeface come from other websites.

To look around quickly, open the menu in the game: it can give you 300 dice and 150 treats, or finish the planet you are on.

## What it is about

- **You free animals, and never own them.** You cannot buy, sell or trade anybody.
- **Hearts are not money.** They are what people give when they see what you do, and you build a home with them.
- **Nobody is ever taken back.** The worst that can happen is that something you built gets broken.
- **A number becomes a name.** In the sheds the animals have a number. Outside they have a name and a family.
- **You win when the farm closes.** Then everybody comes out, also those you never found.
- **In the sanctuary nobody waits for you.** They always have enough to eat, and what you bring is a treat. Nobody gets hungry or sad when you stay away, and nobody there has to do anything in return.

## A round

1. **Roll.** You hop over the tiles, and a day goes by: morning at home, night in the last part.
2. **See where you land** (below).
3. **Build** with the hearts: a shelter, a garden, a pond, a clinic and a lookout, in five steps each. You never wait for it: every tap is a step, and while you hold the button it builds on, also at the next place.
4. **All five ready?** The farm closes, and everybody moves into the sanctuary. From there you fly to the next planet. There are six, with an ending, and after that they go on.

| Tile | What happens |
|---|---|
| **Meadow** | Hearts, and it grows. The more flowers, the more hearts next time |
| **Shed** | Nine hatches, three with a lamp behind them. Everybody you let out is free. At the second lamp you run |
| **Neighbours** | Somebody more who keeps watch at your home |
| **Mud** | A bath, a rest, and some dice |
| **Pen** | They caught you. A double opens the gate for everybody, and otherwise somebody lets you out after three tries |
| **Surprise** | One of ten: a deer who knows a way, a wishing well, a reporter, a rainbow… |
| **Home** | Hearts for every lap, and twice as many if you land on it |

Now and then a truck leaves a shed and drives to your home. Overtake it, and everybody in it is free. Once in every lap you can leap, exactly as far as the animal that runs in front.

## Away from the route

The button with the planet takes you up, to where you see all planets in a row. One of them is in front of you, and the gold button brings you there. It is the same place where the game starts, so it is the menu too.

**The sanctuary** opens when the first planet is free. It has 18 homes, one for every family of four, and every part of it looks like the planet its families come from.

- Treats lie on the route, three in every lap. You also get some with the stars of a parade, and visitors bring one an hour while you are away.
- Tap the apple on the route, and you land with whoever would like something. Close it, and you are back where you were.
- Everybody gets what they like best, and for that a flower grows in their yard. After every four flowers the home gets something new.
- Three flowers are a wreath. Who wears one leaps twice in a lap instead of once. When all four of a family have one, there is one more die every morning.
- When all homes are taken, a new family moves in where the one before has all it wants.

**A planet that is free** stays as you left it, with everything built and all meadows in flower. Tap the path to walk there, or tap somebody to say hello. The button at the top left says "Planets" and brings you back.

**A parade** is a run on such a planet, in about a minute. It takes no dice, so you can also play it when yours are gone.

1. You have ten throws with two dice. Every time you choose: go with the one, with the other, or with both.
2. Where a friend stands, they come along. Every tile counts for everybody who walks, so friends first is a good idea, but not always.
3. A double, or a tile with a butterfly, gives you one more throw.
4. At 200, 350 and 500 steps you get a star. Every star brings treats and dice, but only the first time. After that you walk for your own best.

During a parade the button at the top left says "Finish". What you have until then counts.

## How it explains itself

- **One hint at a time.** A balloon points at the first thing you do not know yet. It goes when you have done that, or after three turns.
- **A card for what needs more words:** friends who run along, the sanctuary and the parade. You see each of them once.
- **Touch something, and it says what it is:** a tile of the route, the hearts, the neighbours, or how many run along.
- **"How to play"** is in the menu, and behind every question mark. It has a page for a round, the tiles, friends and building, and later also for the sanctuary and the parade.
- **A card that comes by itself does not listen for a second and a half,** so you never tap it away by accident. Its button fills up, and then it works. While you keep rolling, cards close by themselves.

## From Monopoly GO to here

| There | Here |
|---|---|
| Dice as energy | The same. They come back by themselves, and a session ends when they are gone |
| The board | The route round a planet |
| Landmarks, five on a board | Five places to live, in five steps |
| The multiplier | Friends who run along: ×2 from two friends, up to ×50 |
| Shields | Neighbours who keep watch |
| The heist | Opening hatches in a shed |
| Jail | The pen, where a double frees everybody |
| The attack by other players | The truck |
| Chance | Surprises |
| Sticker albums | Families that are together again. No doubles, nothing to trade |
| Quick wins | Three things for today, and a gift every morning |
| Net worth | How many animals are free |
| Things to collect on the board, for an event | Treats on the route, for the sanctuary |
| Tournaments | A parade, against your own best |
| A board that is done is gone | You can always go back to a planet that is free |

There is no server, so no other players. Nothing is for sale.

## The numbers

All of them are in [`js/config/economy.js`](js/config/economy.js), with a line about each.

- **Dice:** 75 to begin with. One comes back every 75 seconds until you have 50. On every next planet that is 8 more, up to 98. Gifts can bring you above it.
- **What you earn counts as many times as the dice you put in.** Friends along make you faster, not richer.
- **About half of the dice you use come back** (another roll after a double, mud, gifts). So they always run out, and never too soon.
- **Places get dearer in two ways:** every step costs more than the one before (1, 1.5, 2.2, 3.2 and 4.6 times the first), and the first step goes from 260 hearts on planet 1 to 14,300 on planet 6.
- **On every next planet you earn twice as much and pay twice as much on top of that.** From planet 13 on it stays the same, so the numbers always fit on the screen.
- **Luck has a limit:** if you meet nobody new for a while, the next one surely comes.
- **You find about 0.8 treats for every die,** and that is as many as the families need. The first flower takes 6, and the last one on a late planet 41.
- **The sanctuary never has to pay for the route.** One in twenty hearts comes from there. What you really get is a second leap, and a few dice every morning.
- **A parade gives next to nothing,** so nobody has to walk one to get on. It is there because it is fun.

[`tests/simulate.js`](tests/simulate.js) plays five kinds of players. With 120 of each, for three weeks:

| Player | A session | Planet 1 | Planet 2 | Planet 6 | All homes taken |
|---|---|---|---|---|---|
| One visit of 15 minutes | 85 rolls | 4 min | 14 min | | |
| Casual, twice a day | 75 rolls, 11 min | 4 min | 15 min | 12 days | 18 days |
| Regular, 4 times a day | 68 rolls, 10 min | 4 min | 10 min | 5 days | 7 days |
| Keen, 9 times a day, always with as many friends as possible | 7 rolls, 2 min | 4 min | 10 min | 3 days | 4 days |
| Once in two days | 11 rolls, 4 min | 4 min | 10 min | after the three weeks | after the three weeks |

Most of them spend a tenth of their time in the sanctuary, and a bit less on parades. Who plays short sessions spends more there, because it goes on when the dice are gone.

Nobody got stuck, and in half a year nobody got so many dice or hearts that they stopped counting. The minutes are an estimate of how long the animations take.

## Check it

```bash
sh tests/node.sh tests/rules.js
```

```bash
sh tests/node.sh tests/simulate.js
```

```bash
sh tests/node.sh tests/modules.js
```

The first plays 120 games at random, and saves and loads after every move. The second fails when somebody gets stuck or when dice pay for themselves. The third finds imports that are missing. `tests/node.sh` uses Node, or the one inside VS Code.

With `?debug` in the address, `debug` in the console gives you the game, and `debug.play(5)` plays five seconds by hand.

## Where things are

| | |
|---|---|
| `js/config` | Numbers, texts, animals, planets, colours and icons. Most changes only need this. Hints, cards and "How to play" are in `words.js` |
| `js/sim` | The rules, without any graphics, and saving. A parade has its own file |
| `js/play` | Shows what the rules say happened. `turn.js` is the route, `trip.js` everything away from it, and `visit.js` a planet that is free |
| `js/view` | The 3D world. Everything is built flat, and `bend.js` bends it round the planet while drawing |
| `js/ui` | Buttons, cards, pages and sound. `building.js` and `yard.js` are the two panels at the bottom |

All models, pictures and sounds are made in code, so there is nothing else to load.

Progress is saved on the device, under `animal-escape-4`.

**When you publish a change,** raise the version in `index.html`: at the four style sheets and at `VERSION`. A new file also has to be in the list `MODULES` there. Browsers keep files for about ten minutes, and this way they never mix an old one with a new one.
