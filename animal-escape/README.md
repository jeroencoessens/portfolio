# Animal Escape, version 4

A dice game on little planets, made for a phone you hold upright. You are Pip, a pig who got out. You go back for the others: round the planet, into the sheds at night, and home again, until the farm closes and everybody is free. Then there is another planet.

Versions 1, 2 and 3 are in [`../prototypes`](../prototypes/index.html). Version 4 keeps their idea (roll, hop round a planet, bring animals to safety) and is new in everything else.

There is nothing to install and no build step: edit a file, refresh the page.

## Run it

From this folder:

```bash
python3 -m http.server 8080
```

Open http://localhost:8080. The first time you need an internet connection, because three.js and the typeface come from other websites.

To look around quickly, open Settings in the game: it can give you 300 dice, or finish the planet you are on.

## What it is about

- **You free animals, and never own them.** You cannot buy, sell or trade anybody.
- **Hearts are not money.** They are what people give when they see what you do, and you build a home with them.
- **Nobody is ever taken back.** The worst that can happen is that something you built gets broken.
- **A number becomes a name.** In the sheds the animals have a number. Outside they have a name and a family.
- **You win when the farm closes.** Then everybody comes out, also those you never found.

## A round

1. **Roll.** You hop over the tiles, and a day goes by: morning at home, night in the last part.
2. **See where you land** (below).
3. **Build** with the hearts: a shelter, a garden, a pond, a clinic and a lookout, in five steps each.
4. **All five ready?** The farm closes, and you fly to the next planet. There are six, with an ending, and after that they go on.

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

There is no server, so no other players. Nothing is for sale.

## The numbers

All of them are in [`js/config/economy.js`](js/config/economy.js), with a line about each.

- **Dice:** 75 to begin with. One comes back every 75 seconds until you have 50. On every next planet that is 8 more, up to 98. Gifts can bring you above it.
- **What you earn counts as many times as the dice you put in.** Friends along make you faster, not richer.
- **About half of the dice you use come back** (another roll after a double, mud, gifts). So they always run out, and never too soon.
- **Places get dearer in two ways:** every step costs more than the one before (1, 1.5, 2.2, 3.2 and 4.6 times the first), and the first step goes from 260 hearts on planet 1 to 13,000 on planet 6.
- **On every next planet you earn twice as much and pay twice as much on top of that.** From planet 13 on it stays the same, so the numbers always fit on the screen.
- **Luck has a limit:** if you meet nobody new for a while, the next one surely comes.

[`tests/simulate.js`](tests/simulate.js) plays five kinds of players. With 200 of each, for three weeks:

| Player | A session | Planet 1 | Planet 2 | Planet 6 |
|---|---|---|---|---|
| One visit of 15 minutes | 98 rolls | 4 min | 13 min | |
| Casual, twice a day | 86 rolls, 10 min | 4 min | 13 min | 11 days |
| Regular, 4 times a day | 61 rolls, 7 min | 4 min | 9 min | 5 days |
| Keen, 9 times a day, always with as many friends as possible | 6 rolls, 1 min | 4 min | 8 min | 3 days |
| Once in two days | 10 rolls, 1.5 min | 4 min | 8 min | after the three weeks |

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
| `js/config` | Numbers, texts, animals, planets, colours and icons. Most changes only need this |
| `js/sim` | The rules, without any graphics, and saving |
| `js/play` | Shows what the rules say happened |
| `js/view` | The 3D world. Everything is built flat, and `bend.js` bends it round the planet while drawing |
| `js/ui` | Buttons, cards, pages and sound |

All models, pictures and sounds are made in code, so there is nothing else to load.

Progress is saved on the device, under `animal-escape-4`.

**When you publish a change,** raise the version in `index.html`: at the three style sheets and at `VERSION`. Browsers keep files for about ten minutes, and this way they never mix an old one with a new one.
