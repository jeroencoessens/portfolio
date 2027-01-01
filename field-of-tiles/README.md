# Field of Tiles, web version

A browser prototype of a Unity game (`MyVeganWorld` in the separate VeganWorld project). It is live at https://jeroencoessens.github.io/portfolio/field-of-tiles/. Walk around a hexagon planet where every red tile is land we use for farmed animals, in true proportion. Begin where you like, talk with the farmers, win over the residents, free the land, and decide what grows there instead.

There is nothing to install and no build step: edit a file, refresh the page. A refresh puts you back where you were.

## Run it

From this folder:

```bash
python3 tools/serve.py
```

Open http://localhost:8080. The first time you need an internet connection, because three.js comes from another website. After that the game also [starts without one](#without-internet). To try it on your phone, on the same wifi:

```bash
python3 tools/serve.py --lan
```

## Tune the economy

Press **L** in the game, or open it under Menu, Settings. The Economy Lab lets you:

- **change any number while playing.** It works at once. Changed numbers turn yellow, with the standard value and an undo button below them.
- **see the effect before you play.** An automatic player runs 10 to 60 minutes in a moment and compares your numbers with the standard. It plays without talking to farmers.
- **start from a preset**: Full game (the standard), Unity, Quick demo with everything open at once, Builder or Long haul.
- **share it.** "Copy link" gives a link that opens the game with your numbers and the same planet.
- **skip the waiting** with the test tools: free resources, the next level, 10× speed, an hour or a day later, all vehicles, everything the regions teach.

The standard is `OUR_CHANGES`, at the top of [`js/config/economy.js`](js/config/economy.js). It lists only what differs from Unity, and that is the preset Full game:

| | Unity | The standard |
|---|---|---|
| **A strong Partner** | every level makes every step on the whole planet stronger | grows in [six stages](#a-partner-grows-in-stages), each for its own land |
| **Winning over a farm** | 7 steps, and fewer the stronger you are | 5, however strong you are |
| **A Partner level** | never more than 6,400 | keeps getting dearer until 1,000,000 |
| **A new Partner** | the same price every time | 10% dearer each time |
| **Buildings** | 10% dearer with every one you build | keep their price. What opens later costs four or five times as much |
| **What buildings earn** | every one of them earns | every Partner looks after a few of each kind: 3 Forests, 2 Sanctuaries, 2 Townships, 1 Reserve and 1 New Tech |
| **Better buildings** | do not exist | insight makes all buildings of a kind better at once, ten levels for each |
| **Looks** | one for each building | three. You unlock the second with votes and the third with mission credits, once |
| **Missions** | count one after the other | what you do counts for all of them at once |
| **Missions, goals and gifts** | bring the same on every day | [keep up](#what-you-are-given-keeps-up) with what you earn |
| **Votes** | pile up, because there is little to buy | also pass [laws](#laws), and unlock looks |
| **Mission credits** | come from real actions, and from levels paid with votes | also come from missions, stars, the goals of a day, and every level after the 17th |
| **The shop** | also sells signups for mission credits | trades one way only, towards what is rarer |
| **Insight** | may go below zero, 5 for each tile | a real limit, 2 for each tile |
| **Standing still** | 2 insight a second for each tile | 1 every 2 seconds, and none while auto-walk steers |
| **Fewer than 30 signups** | insight comes as always | four times as fast, so the next Partner is 15 seconds away instead of a minute |
| **After the tutorial** | nothing | 60 insight, so the first tiles do not have to wait for it |
| **A Township** | makes every Partner pay insight too | pays its own insight |
| **An Advisor that takes votes** | brings as many mission credits as you have vote power | brings 1 credit for each level |
| **Something you did in real life** | frees the purple tiles around you, as often as you press the button | is a [choice next to paying insight](#activism), and each of nine actions counts once a day |
| **Where you build** | only on land you freed | on every free green tile, for 25% less on land you freed |
| **Photos** | one of every animal | eight of every animal, and [film rolls](#photos-and-film-rolls) that bring them |
| **What you can do** | everything at once | begins with walking, freeing and a Forest. The rest opens one by one, with your [level](#levels-one-new-thing-at-a-time) |

To make your own numbers the standard, press "Copy JSON" and paste the result there. The Unity values stay below it as the reference, and the preset Unity plays them.

### A Partner grows in stages

Every level makes the land of a Partner one tile larger. At some levels it also reaches the next stage, and then every step you take there brings more:

| From level | A step on a farm brings | Freeing a tile brings | Farms that listen along |
|---|---|---|---|
| 1 | 2 signups | | only the ones you touch |
| 3 | 4 signups | 1 vote more | |
| 6 | 7 signups | 2 votes more | those 1 tile away |
| 9 | 10 signups | 3 votes more | 2 tiles away |
| 12 | 15 signups | 4 votes more | 3 tiles away |
| 15 | 21 signups | 5 votes more | |

A stage counts only for the land of that Partner. So a new Partner begins small again, and a step never brings more than 21. The building gets one more flag for every stage.

Before this, every level of every Partner made every step on the planet stronger. For somebody who plays three times a day, one farm then brought 27 signups after two minutes and 1,482 after a week. Now it goes from 24 to about 105. The table is `stages` in `economy.js`, and "Stages of a Partner" in the lab. Each stage has its own numbers, so you can make one stronger without touching the others.

### What you are given keeps up

A mission, a goal of the day, a gift, a wild place or something you did in real life is worth a number of steps on a farm. One of those steps brings what a step brings at your strongest Partner, or what all your buildings earn in one second when that is more. So a reward never becomes too small to notice, and it never runs ahead of what you earn. The numbers are called `steps` in `economy.js`, and `rewards.seconds` says how much a step is worth.

### What the forecast says about the Unity numbers

Tiles freed after 20 minutes. Each row is the average of 48 automatic runs on four planets, and chance alone can move it by about 4%. All of them begin in Vienna. The automatic player never hesitates, so compare the numbers with each other and not with real players.

| Change | Tiles freed | Compared with Unity |
|---|---|---|
| Unity as shipped | 209 | |
| No insight debt | 197 | −6% |
| No insight debt, and 10 insight per tile | 170 | −19% |
| 10 insight per tile, debt allowed | 195 | −7% |
| No signup power from Partner levels | 177 | −15% |
| Partners grow in stages, each for its own land | 209 | 0% |
| Only one farm at a time (touch distance 1.08) | 188 | −10% |
| 10 steps per farm instead of 7 | 187 | −10% |
| Each Partner level 1.6× as expensive, instead of 2× | 216 | +4% |
| Preset Full game, the standard here | 272 | +30% |
| The same without levels | 233 | +12% |

Every level brings a gift, and that is why the standard is faster with levels. The automatic player goes through about 12 of them in this time, where people take two or three days.

**Insight is not a real cost in Unity**, where it is called pity. Liberating may push it below zero without limit: you can end up hundreds of points in debt and nothing happens. So doubling the price takes only 7% of the land there, and 19% without debt. The standard switches debt off, so insight and the real-world actions are a real choice. A talk brings 20 or 40 insight, a visit to a friend 50, and an animal in a wild place up to 100. That is far more than you get by standing still.

To make this table again, or to compare sets of your own, edit the list at the top of [`tools/compare.mjs`](tools/compare.mjs) and run:

```bash
tools/node.sh tools/compare.mjs
```

### What happens over several days

The forecast plays one session. This plays three short sessions a day, with the hours in between, and shows where the signups come from:

```bash
tools/node.sh tools/days.mjs
```

Examples for other days, sessions and numbers are at the top of [`tools/days.mjs`](tools/days.mjs). After four weeks:

| Numbers | Tiles freed |
|---|---|
| Unity (add `28 3 4 '{}'` to the command) | 384, almost all in the first two weeks |
| The standard (add `28`) | 4,561 |

In Unity a Partner level never costs more than 6,400. After a while another level is always the best buy, so the automatic player hardly frees land any more. With the standard numbers the price keeps rising, so land stays worth the walk.

### Four things to collect, one job for each

From what you use all the time to what you save for something special. They join the top of the screen one by one: signups and insight from the start, votes at level 7, mission credits at level 10. A tap on one tells where it comes from and what it is for. On the first day an automatic player who plays three times earns about 16,000 signups, 1,300 insight, 2,100 votes and 5 mission credits.

Measured over four weeks, with twelve automatic players who also talk and do small requests:

| | Its job | Comes from | Goes to |
|---|---|---|---|
| **Signups** | more places | hours away 43%, buildings 37%, wild places 15%, steps on farms 3%, goals and levels 3%. On the first day steps are half of it | Partner levels 95%, buildings 5%. In the first week buildings take 25% |
| **Insight** | better places | hours away 52%, Townships 45%. In the first days also talks, friends, film rolls and peaceful tiles | better buildings 80%, New Tech and new Partners 19%, freeing land 1% |
| **Votes** | the rules of a region | hours away 51%, buildings 43%, missions 5%, Partner levels 1%. On the first two days missions are almost half of it | laws 99%, looks 1% |
| **Mission credits** | something special | missions 40%, stars 35%, the goals of a day 13%, levels 12%. Activism and the shop come on top | special looks |

The rules behind them, worth keeping when you add something:

1. **What you build often keeps its price.** What you buy once gets a lot dearer each time: a level, a law, a look.
2. **Every resource needs a use that gets dearer each time.** Without one it piles up, as votes did in Unity.
3. **Trading goes one way**, from what you have a lot of to what is rare, and at a bad rate. Votes become one mission credit, once a day.
4. **A look never makes you stronger.** So it can be expensive without making the game harder for whoever leaves it.
5. **Nothing comes from nowhere.** The menu behind a resource names every source and every use that is open, from the list `WAYS` in `js/config/resources.js`. A test fails when one is missing.
6. **A reward is worth steps, never a fixed number.** A fixed one is a lot on the first day and nothing after the fifth.

There is no shortcut. Players who put everything into Partners, into the shop or into Advisors free 11%, 19% and 33% less land in four weeks than players who do a bit of everything.

### What the numbers do not do well yet

- **The land runs out.** With three visits of four minutes a day the whole planet is free after about seven weeks. After that only the wild places, the friends, the photos and the requests go on.
- **The numbers grow, the pace does not.** After four weeks you earn about 60 times as many signups a day as on the first day. What a Partner costs grows just as fast, so you still free 75 to 225 tiles a day.
- **Mission credits run out of uses.** After about ten days an eager player has all six special looks, and the credits pile up. More looks to choose from would help most.
- **Talks take time that frees no land.** Somebody who never talks with a farmer frees 20% more land in four weeks. So a talk has to be worth it as a story.
- **Buildings make you only a little faster.** If they earned nothing, you would free 15% less land in four weeks, because walking sets the pace.
- **Who plays a lot opens everything on the first day.** The levels are made for short visits. Somebody quick who plays on has all of them after about 25 minutes.
- **More than a third of the time is walking.** Other numbers do not change that. The requests give the walk a reason.

## The whole planet is open

No place is locked, and no part of the world is finished.

- **You choose where to begin.** The first screen suggests Vienna, with a lot of red land around it. You can also pick one of 56 other cities or tap any place on the planet. They are mostly the less famous ones, such as Sofia, Kigali and Kathmandu. Your first Partner stands on the best free tile nearby, in the same region. A saved planet has the name of the city where it began, and on the title screen you can zoom in and begin somewhere else.
- **You can go anywhere, for free.** You walk wherever you like from the first minute, and from level 13 you also fly. The menu Travel (V) shows who wants to talk, and every region as a picture from space. A tap on a region opens its page, with its stars and laws, who lives there, and where you can go: 75 cities in all, and your own Partners. On the globe you tap them. The eye there hides all names and faces, for a clear view of the planet.
- **Every flight asks first**, wherever you press it. A card then shows where you are going until you stand on the ground, and "Fly back" brings you back. What is close by you can also walk to: "Walk" gives you an arrow.
- **Where nobody helps you yet, you look for a Partner.** It is all you can build there, so the green button says so. Its menu tells how many tiles you could build on and how many farms you could free, and a golden line on the planet shows the land this Partner would open.
- **Every region has a guardian with a vehicle from there**, such as a felucca on the Nile or a school bus on the Great Plains. One bus is as fast as another, so this is about how they look. In the shop you choose between the ones you have.
- **Every region teaches something that works everywhere.** Talk with one farmer in Niger, and wild places take 20% less time on the whole planet.

| You learn it in | What it does everywhere |
|---|---|
| Europe | Missions bring 40% more votes |
| Sub-Saharan Africa | Wild places need 20% less time |
| North Africa & Middle East | Townships bring 50% more insight |
| Siberia & Northern Asia | Animals come out for a photo 25% more often |
| East Asia | Every step on crops brings 1 more insight |
| South Asia | Your land earns 4 hours longer while you are away |
| Southeast Asia & Indonesia | Farmers nearby want to talk 5 farms sooner |
| Australia & Oceania | Reserves bring 50% more votes |
| North America | Building on freed land costs 10% less |
| Central America & Caribbean | Forests bring 50% more signups |
| South America | Forests cost 25% less |
| Polar Regions | Room for 1 more wild place |

The numbers are under `lessons` in `js/config/economy.js`, and under "What regions teach" in the lab. With all twelve from the first minute, automatic players freed just as much land in four weeks. So a lesson is a nice extra, and nobody has to travel to keep up.

**Some places are quieter.** Islands and deserts have fewer farms, so a game there starts more slowly. 18 cities with little red land are only stops, but whoever taps the planet can still begin there. Below is what a slow beginner frees, somebody who walks, hesitates and looks around first, but skips every lesson. Each number is the average of six planets.

| Begin in | Tiles after 5 minutes | After 10 minutes |
|---|---|---|
| Vienna | 45 | 81 |
| 50 others, such as Kyiv, Brasília and Kathmandu | 34 to 46 | 62 to 86 |
| Erbil, Lisbon, Madrid, Panama City, Samarinda, Tabriz | 31 to 40 | 57 to 61 |

## Levels: one new thing at a time

What you do brings XP, and every level opens one thing. Until then its button is not there. So a new player sees two resources, one menu, and what to do next.

| Level | Opens | And with it |
|---|---|---|
| 1 | Walking, winning over farms, freeing land, the Forest, a new Partner outside your reach | |
| 2 | **Planet**: how much land it is about, and how much you freed | |
| 3 | **Animals**: they come out for a photo | Crops |
| 4 | **Farmers** who talk with you | A Partner inside your reach |
| 5 | **Today**: goals and a friend | Sanctuary |
| 6 | **Wild places** | |
| 7 | **Missions**, Advisors and industrial hubs | Votes |
| 8 | **Auto-walk** | |
| 9 | **Film rolls**: photos of who comes by when nobody is there | |
| 10 | **New looks** | Mission credits |
| 11 | **Questions** and What if | |
| 12 | **Better buildings** | Township |
| 13 | **Travel**: flying | |
| 14 | **Guardians** and their vehicles | Small requests |
| 15 | **Laws** | An Advisor to build |
| 16 | **Stars** | Reserve |
| 17 | **Shop** | New Tech |
| 18 and up | nothing new, only the gift and a mission credit | |

[Activism](#activism) has no level. It is there from the end of the tutorial.

First comes everything around your own Partner, and flying to the rest of the planet only after that.

- **The hexagon in the top left corner is your level.** Its edge fills with XP. A tap shows how far the next level is, what the next three open, and what brings XP.
- **When the hexagon is full, the next level is there a second or two later.** It waits only while a menu is open, or while the camera shows you around. One screen says what is new and gives you the signups of 45 steps on a farm and 30 insight.
- **Its button starts a short lesson**, in the game itself and with the same arrow as the tutorial: take this photo, walk to this farmer, build a Meadow here. A lesson waits until it is possible, gives up after a minute, and can be skipped. Under Menu, Help you can do each of them again.
- **What is closed is hidden or grey.** A button, a resource or a whole menu is hidden, because you would only wonder what it is. Inside a menu that you already use, whatever opens in the next three levels is grey and shows its level, so there is something to look forward to.
- **No place waits for a level.** You can walk anywhere from the first minute.
- **A planet keeps what it had open**, also when you change the order of the levels. On a planet from before there were levels, everything is open. The preset Quick demo opens everything right after the tutorial. So does the lab, when you switch off “Open one thing at a time”.
- **To show the game to somebody**, open Menu, Settings, “Unlock everything”. It skips the tutorial and the lessons, goes to level 17 and gives you enough of everything to try it: `PURSE` in `js/config/levels.js`. You cannot undo it on that planet.

The level at the end of a day, for four kinds of automatic players who take their time like people do:

| Plays | Day 1 | Day 2 | Day 3 |
|---|---|---|---|
| three times 4 minutes, slowly | 7 | 11 | 14 |
| once 10 minutes, slowly | 6 | 10 | 12 |
| three times 4 minutes, without photos and talks | 6 | 10 | 13 |
| three times 4 minutes, quickly | 11 | 16 | 20 |

Somebody slow reaches the missions after about 12 minutes of play, the film rolls after 16 and flying after 30. Somebody quick needs about half of that.

To open something earlier or later, move its line in [`js/config/levels.js`](js/config/levels.js). How much XP everything brings is under `levels` and `xp` in `economy.js`, and in the lab.

## Talking with farmers

Sixteen farmers have a story: five in Europe, and one in each of the eleven other land regions. They live near the same place on every planet, they wave at you, and the globe shows their faces. Whoever wants to talk stands in a golden circle, whoever you talked with in a green one. Next to one, press the Talk button.

- **A talk is one question back.** You choose from three answers. One asks about what matters to this person. The other two do not help yet, but they spoil nothing: you try again, and every talk ends well.
- **The farm is free at once**, and the farmer becomes a Partner on the spot. Their building is a small one at the back of the tile, so you keep seeing who helps you. The first talk in a region also teaches you something that works everywhere.
- **Then comes what changed, and a fact with its source.** The people are made up, the facts are not.
- **Others come up to you.** After every 15 farms you free, somebody nearby wants to talk. There are 12 of these short talks. The farm and its neighbours can then be freed at once.
- **Nothing that was said gets lost.** You can stop halfway and go on later. You can read every talk again, next to the person or under Travel, also when somebody who came up to you has left. The game keeps the last 40 of those.

The numbers are under `talks` in `js/config/economy.js` and under "Talking with farmers" in the lab. The Today menu says who to visit next: first somebody from your own region, then the others in the order of the list.

## Activism

At a purple tile you have two ways to free the land. The large button pays with insight. The small one in the bottom left corner, gray with purple, is for what you did in real life, and it brings you something instead of costing it. You have it from the end of the tutorial.

Its menu has nine things: six that take a few minutes, such as a plant-based meal, a good talk or a petition, and three that take an hour or more, such as cooking for others or helping at a sanctuary. You choose what you did today, and the button shows what it brings: votes, insight, and a mission credit for the first one of the day. It frees the purple tiles near you, or else the closest farm. What takes an hour counts three times.

- **It is built on trust.** Nobody checks what you choose. Each of the nine counts once a day, so there is no reason to keep pressing.
- **It helps, and nobody needs it.** An automatic player who does something every day frees 1% more land in four weeks. In the first days it is 5% to 14% of all votes.
- **Another app can report what you did.** `game.activism.act(['meal'])` is the one way in, so a tool that knows about an action only has to call that.

The actions are in `js/config/activism.js`, the rules in `js/sim/player/activism.js`, the numbers under `activism` in `economy.js`.

## Photos and film rolls

There are 632 photos: eight of each of the 79 animals. They all go into your photobook, under Animals (C).

| The animal | When |
|---|---|
| says hello | always the first photo of an animal |
| drinks, plays, sleeps or yawns, or has little ones with it | at any time |
| stands in golden light | around sunrise and sunset |
| is out by night | when it is dark |

There are two ways to get them, and both are worth something of their own:

- **You take one yourself.** When you build something, an animal may come out. What you build decides who comes, and the first photo of an animal is always one that you took.
- **You find a film roll**, from level 9. A small camera watches the land you freed and sees who comes by when nobody is there. So a roll has what you cannot see yourself: three photos that you do not have yet, also of animals you never met.

A roll is a present and asks for nothing. You tear it open, pull the film out, and each photo develops from a dark negative, the rarest one last. Then you see them land in your photobook. It brings 50 insight and 15 XP.

- **When you get one:** at level 9, then after 15 tiles, and each time after 5 tiles more than the last time. Every new day one comes from far away, first from where you know nobody yet.
- **You can have three closed ones.** They never expire, they cannot be bought, and none of them ever has a photo that you already have.
- **Its cover tells what is on it**, such as Sleepyheads or After dark, and the region it comes from.

With three visits a day an automatic player finds four or five rolls on each of the first three days, and about two a day after the first week. After four weeks it has 594 of the 632 photos.

The moments and the covers are in `js/config/photos.js`, the rules in `js/sim/nature/rolls.js`, the numbers under `rolls` in `economy.js`. Each picture is taken on a small stage the moment you look at it (`js/view/pictures/photos.js`), with land from that region and the right light. So the photos add nothing to what a player has to download.

## Laws

Votes pass laws, on the page of a region under Travel (V). A law works in its whole region, for good. You need a Partner there first, because change starts with the people who live there.

| Law | What it does in that region |
|---|---|
| No more cages | Chicken farms bring twice as many signups |
| Room to turn around | Pig farms do |
| No more live export | Cow farms do |
| Plants on the school menu | Farms next to Crops need 2 steps less |
| Money to change | Partner levels cost 25% less |
| Paid for nature | Forests, Sanctuaries and Reserves bring 50% more |
| No new mega farms | Industrial hubs listen without an Advisor |
| A river has rights | Animals come out for a photo twice as often |

A law costs 2.5 votes for every farm in the region, and each one makes the next 15% dearer. So a quiet region is a cheap place to begin, and a busy one is something to save for. Every law shows where something like it exists in real life: 31 examples from eight parts of the world, each with its source. After four weeks an automatic player has passed about 50 of the 96.

## Stars

Every region has stars to earn, in any order. Europe has all five, the other eleven have the first two for now.

| Star | What it takes |
|---|---|
| 1 | Free 45 tiles, or a tenth of the farms in a small region |
| 2 | Photograph 4 kinds of animals |
| 3 | Pass the first law |
| 4 | Grow 5 wild places side by side |
| 5 | Free every red tile |

Each star brings 3 mission credits and 20 XP. A star is a reward and never a gate, so nothing waits for one. You see them from level 16. What you reached before that counts at once and brings its credits.

An automatic player who comes three times a day and talks with people has about 19 of the 27 stars after a week, and 26 after four weeks. The stars hardly change the pace: without them it frees 2% less land.

The goals are in `js/config/stars.js`, the numbers under `stars` in `economy.js`. Today (N) shows the next star where you are.

## Small requests

Farmers you talked with and animals you spotted ask for something small: a market for Anke's carrots, or leaves for a hedgehog to sleep in. There are 29 of them. Two are open at the same time, a new day brings one more, and none of them ever runs out. Today (N) shows them, and the build menu marks what somebody would like here.

Animals also like some looks of a building better than others. The build menu shows who would come to see it, once you have spotted them.

## What a freed tile stands for

All red tiles together stand for all livestock farming on Earth, and every tile for an equal share of it. Planet (M) shows what your freed tiles would mean there. On the standard planet, with 6,185 red tiles:

| | One tile | All red tiles | Where it comes from |
|---|---|---|---|
| Land | 6,100 km², larger than Brunei | 38 million km² | Our World in Data |
| Animals not killed for meat, every year | 13 million | 83 billion | Our World in Data, for 2022. Without fish, and without the male chicks of the egg industry |
| Greenhouse gas, every year | 1.2 million tonnes of CO₂e | 7.2 billion tonnes | Our own sum, from shares published by Our World in Data |

**Then and now** shows your planet on the first day next to today. The button beside it makes a picture of both to share, without any personal details.

Real farms differ a lot, because cows need far more land than chickens. The menu says so too, and links to every source. The sum is in `js/sim/impact.js`. The figures, and the countries to compare with, are in `js/config/facts.js`. The animals you rescue in the game are counted apart, under Animals.

## What if

Under Planet (M) you can guess how much of today's farmland we would still need. You move a slider and the planet shows your guess in red. Then you see the answer.

| What if | Farmland we would need | Where it comes from |
|---|---|---|
| everybody ate only plants | 24% | [Our World in Data](https://ourworldindata.org/land-use-diets) |
| nobody ate beef or lamb | 54% | Our World in Data |
| we halved meat, milk and eggs, worst farms first | 49% | our own sum from [Poore and Nemecek](https://ora.ox.ac.uk/objects/uuid:b0b53649-5e93-4415-bf07-6b0b1227172f) |
| no food was wasted | 80% | [Gatto and Chepeliev](https://www.nature.com/articles/s43016-023-00915-6) |
| everybody ate like people in the USA | 278% | [Alexander and others](https://www.pure.ed.ac.uk/ws/files/28108199/) |

These are calculations and not forecasts, and the studies do not all count farmland in the same way. The question mark in the game says what to keep in mind for each one. They are in `js/config/whatif.js`. A guess brings insight once, right or wrong.

## Coming back tomorrow

These parts are our own, Unity only had a free gift once a day. All their numbers are in `js/config/economy.js` and in the lab.

| What | How it works | Numbers |
|---|---|---|
| **Wild places** | Leave a free tile to nature. A meadow takes 15 minutes, a thicket 4 hours, a woodland 20 hours, also while the game is closed. Then an animal moves in and waits for its photo. | `wild` |
| **Hours away** | Your buildings earn 1% of their normal income while the game is closed, for 8 hours at most. | `away` |
| **Today** | What came in, what grows, friends whose story goes on every day, small requests, three goals and a question. After the third goal you see what you did today, so there is a good moment to stop. | `daily`, `requests` |

**To try it without waiting:** build a Meadow, and press "1 day" under "Skip time" in the lab's test tools. The game then says hello as if you had been away.

## Share it

- **One file:** the command below writes `dist/field-of-tiles.html` (3.9 MB), which opens with a double click and can be sent in a chat. It still gets three.js from the internet. Links that carry your numbers only work from a website, so the file offers "Copy JSON" instead.

  ```bash
  python3 tools/build_single_file.py
  ```

- **On a home screen:** open the website on a phone and choose "Add to Home Screen". The game gets its own icon and opens without the browser around it. The name and the icons are in `manifest.webmanifest` and `assets/icons/`. Do not add Apple's transparent status bar (`black-translucent`): on an iPhone it moves every touch by the height of that bar.
- **A website:** upload this folder to any static host. There is nothing to build. In this portfolio, a push to `main` puts it online.

### Without internet

A website is not on your device: every visit gets it again, and three.js comes from yet another website. So on the first visit the game puts a copy of all its files in the browser, about 3.5 MB. From then on it also starts without internet, and your planet is there as always. Settings says "Also plays without internet" once that copy is complete.

- **With internet you always get the newest version**, and the copy is renewed with it.
- **It needs one visit with internet first**, and an `https` address or `localhost`. So it does not work for a phone that opens the game over wifi from your computer, and not for the single file.
- It is one small script, [`sw.js`](sw.js). The call is `keepCopy()` in `js/ui/device/browser.js`.

## Where everything is

| Folder | What is in it |
|---|---|
| `js/config/` | Everything to write or to tune: numbers, texts, places, animals, people, colours. Most changes only need this folder |
| `js/sim/` | The rules, without any graphics: `planet`, `economy`, `people`, `nature` and `player`. `game.js` puts them together |
| `js/view/` | What the planet looks like: `world` is what stands and moves on it, `models` are the shapes, `pictures` the photos and portraits |
| `js/ui/` | The screen: `hud` while you walk, `menus`, `globe` for flying, `film` for the rolls, `start`. `kit` has the pieces that every screen is built from, `device` is touch, keys and sound |
| `css/` | The styles, with a file in `css/menus/` for each kind of menu |
| `tests/rules/` | The tests, one file for each topic |
| `tools/` | The forecast and the days in the terminal, the one-file version, and a page with all models side by side |

`js/app.js` connects the three parts. The rules know nothing of the screen: they say what happened with `game.emit()`, and the planet and the screen listen with `game.on()`. So a rule can be tested without a browser, and the screen can change without touching a rule.

## Add things

**A building** takes three small edits. It then appears in the build menu, on the map, in the lab and in the forecast.

1. `js/config/economy.js`: a price under `build.inside`, and optionally what it earns under `income`.
   ```js
   ORCHARD: { resource: 'SIGNUPS', cost: 80, growth: 0 },          // in build.inside
   ORCHARD: { resource: 'SIGNUPS', perSecond: 0.3, care: 3 },      // in income, 3 of them for every Partner
   ```
2. `js/config/buildings.js`: its name in `BUILDINGS`, and its place in `KINDS`, the order of the build menu.
   ```js
   ORCHARD: { name: 'Orchard', about: 'Fruit and nuts for people.' },
   ```
3. `js/view/models/green.js` or `towns.js`: what it looks like. A tile is about 4 units wide.
   ```js
   ORCHARD(s) {
     for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) s.next([x, 0, z], true).tree(x, z, 1.1);
   },
   ```

**Another look for a building**: a name and a text in `BUILDINGS`, its id in the list `STYLES` right below it, and a model with the same id. The build menu shows it as one more picture. What unlocks it stands under `looks` in `economy.js`. All looks of a building cost and earn the same. Animals that live there go in `RESIDENTS` in `js/view/world/creatures.js`.

**An animal**: add it to a region in `js/config/regions.js`, for example `u('otter', 'Eurasian Otter', 'DUCK_POND WETLAND')`, where `c`, `u` and `r` mean common, uncommon and rare. The last part lists the looks of buildings that it likes. Then describe it in `js/view/models/animals.js`: `otter: rodent({ color: '#7a5a40', len: 1.0, leg: 0.15, tail: ['long', 0.6] })`. All its photos follow from that.

**More photos**: a new moment is one entry in `MOMENTS` in `js/config/photos.js`, with an icon, a name, what a roll full of them is called and the colour of its cover. Then every animal has one photo more. How the animal stands, and what is around it, is one entry in `DOES` in `js/view/models/animals.js`.

**Something to do in real life**: one entry in `ACTIONS` in `js/config/activism.js`. With `long` it counts three times.

**A friend, a story or a question of the day**: all in `js/config/daily.js`. Every fact needs a source that people can open. Add it to `SOURCES` in `js/config/facts.js` first, then use its name. The tests fail when a source is missing.

```js
{ id: 'emissions', ask: 'How much of all greenhouse gas comes from food?', options: ['6%', '26%', '56%'],
  answer: 1, text: 'About 26%. Animal products make up about half of that.', source: 'emissions' },   // answer counts from 0
```

**A farmer or a short talk**: in `js/config/farmers.js`, where the top of the file explains how a talk is written. A farmer needs a place on the map, a look, three answers and a fact with a source. The first answer in the list is the one that helps, and the game mixes them. The list `WORRIES` below it holds the short talks, `LOCALS` the names for each region, `WARDROBE` the clothes. The tests check that every region keeps somebody to talk with, and that Europe has the most.

**A law**: its text is in `js/config/laws.js`, its number under `laws` in `economy.js`. A law that does something new also needs one line in the rules, with `laws.value('nature', tile)` where the number is used. Every law needs at least two real examples with a source.

**A small request**: one entry in `js/config/requests.js`, with who asks, what for, and the thanks of a farmer. The tests check that it can be done.

**A city**: one entry in `CITIES` in `js/config/cities.js`. A `city` is also a place to begin, a `stop` is only there to fly to. The first one in Europe is where the game suggests to begin. The tests check that every city lies in its region, and that every place to begin has a lot of red land around it.

**Something that a level opens**: one entry in `UNLOCKS` in `js/config/levels.js`, with an icon, a name, one text and the lines of its lesson. Then ask `game.levels.has('id')` wherever the button or the rule is. What the lesson points at and what ends it is one entry in `STEPS` in `js/sim/player/guide.js`. For a building or a resource its own id in one of the lists is enough.

**A star**: its icon and texts are in `js/config/stars.js`. `COMPLETE` lists the regions that have all of them, so another region gets its last three stars with one word there. A star with a new goal also needs one line in `js/sim/player/stars.js`.

**A “What if”**: one entry in `js/config/whatif.js`, with the answer from a study and what to keep in mind.

**A vehicle, or a guardian**: a vehicle needs a name in `VEHICLES` in `js/config/guardians.js` and a model with the same id in `js/view/models/vehicles.js`, where the top of the file explains how. Then give it to somebody in `GUARDIANS`.

**What a region teaches**: the text is in `LESSONS` in `js/config/regions.js`, the number under `lessons` in `economy.js`. A lesson that does something new also needs one line in the rules, with `lessons.value('africa')` where the number is used. It is 0 until the player knows it.

**Another word for insight**: change the name of `PITY` in `js/config/resources.js`. The top bar, the menus and the hints follow.

**A way to earn or to use a resource**: one entry in `WAYS` in `js/config/resources.js`, with the reason that the rules give it in `game.give()`. The number beside it comes from `js/sim/ways.js`.

**Numbers and icons in a text**: `{laws.cages%}` becomes the number from `economy.js`, so a text never falls behind. `:SIGNUPS:+50%` becomes the icon with its number.

**Texts, facts and colours**: tutorial and hints are in `texts.js`, figures and sources in `facts.js`, colours and light in `look.js`. The Help menu shows the same tutorial, levels and hints, so there is only one place to edit.

**A menu**: one file in `js/ui/menus/`, with a function that returns a title, a body and what stands at its foot, and one line in `panels.js` in the same folder. A menu with several parts has a folder of its own, such as `build`. The pieces to build it from are in `js/ui/kit/parts.js`, and the cards for people, animals, regions and vehicles in `js/ui/menus/cards.js`.

### Where things go on the screen

The planet is what people come for, and they drag and tap in the middle of the screen. So the middle stays free, and everything else has a fixed place:

| Place | What | File in `js/ui/hud/` |
|---|---|---|
| Top left | Your level, in a corner of its own | `level.js` |
| Top | What you collect. Below it the mission, which folds to an icon, its number and what it brings, and one short message at a time. With more than one mission a badge says how many, and a tap shows them all | `resources.js`, `quest.js`, `notes.js` |
| Top right | The menus, four at most | `tools.js` |
| Bottom middle | What you can do here: one coloured button, the rest as small tools beside it | `situation.js`, `actions.js` |
| Bottom right | What you use while walking: Fly, Auto-walk, Today | `tools.js` |
| Bottom left | Activism, at a purple tile. Otherwise now and then a question, for who is curious | `actions.js`, `questions.js` |
| On the planet | Names and numbers of what is close: four at most, the rest is a small sign until you come nearer. What you get or pay flies up from the tile | `labels.js`, `floats.js` |

**What you do not need yet is not there**, see [Levels](#levels-one-new-thing-at-a-time). A new feature opens at a level of its own. Film rolls are the one thing that takes the whole screen (the folder `js/ui/film/`), and the game waits meanwhile.

**A new feature gets a place inside a menu, not a button of its own.** What freed land means, What if and questions belong under Planet. People, and everything about one region, such as its stars and laws, belong under Travel. Wildlife is under Animals, what waits for you under Today, everything else under Menu.

**A menu shows pictures you can tap.** What you tapped is explained in one box below them. The next step is one green button at the foot, always in the same place. Two menus deep is the most.

**A button never moves.** The build menu shows the kinds in the order in which they open, so a new one comes after what you know. Wild places stand on turquoise and a Partner on violet, because they are not like the other buildings.

**An explanation waits behind a question mark**, and lists that you rarely need are folded.

**Every colour has one meaning.** Dark olive is what is always there. Green is the next step, on the planet and in the menus: Build, Continue, Fly. Gold waits for you, turquoise is a guardian, purple is ready to be freed, and red is only for farms and factories. A gray button with a purple edge is the other way to free land.

**Only what you can press has a raised edge.** It goes down under your finger. A price that you cannot pay yet fills up like a bar until you can.

**An icon, a number or a bar goes before a word.** What is always on screen has only an icon, and the coloured button its one word. The same word never stands on every row of a menu. Screen readers still get the words, from `aria-label`, and the mouse shows them. A text that sends you to a menu shows its icon: `:travel:Travel`.

**One style for everything.** At the top of [`css/base.css`](css/base.css) are the six sizes of text, of which 14 pixels is the smallest, and the corners: a menu is rounder than a card in it, and a card rounder than what it holds. `js/ui/kit/parts.js` has the pieces, so a new menu looks like the others by itself:

| Piece | For |
|---|---|
| `hero` | the one big number of a menu |
| `card` | something with a picture, to tap or to look at |
| `figure` | a number and what it means |
| `fold` | a row that opens in place, and comes into view |
| `entry` | a row that opens another menu |

An arrow at the end of a row always means that it opens something. A text always fits its button, also with a high price on a phone of 320 pixels.

**A message says only what is new**, and one at a time. What you know already just happens, with a sound or a small movement. Confetti is for land you freed, new levels and new vehicles.

**Animations, vibration and sound each have a switch** under Settings, and the time of day can stand still. The game also follows a device that asks for less motion (`js/view/motion.js`).

Two rules keep the menus scrolling smoothly:

- Only the layer `.pad` listens to the mouse wheel and to touch, and it ends where a menu begins. A listener on the whole window makes the browser wait for the game at every step. The names and faces on the globe are inside that layer, so you can also drag and zoom on them.
- While a menu is open, nothing moves underneath it. The resources only change their number.

### What the planet looks like, and what it costs

A calm, light country, in which only what matters is bright. All its colours are in [`js/config/look.js`](js/config/look.js):

- **The land comes from a picture taken in space**, which is far too dark to walk on. `LAND` makes daylight of it: the darker a tile was, the lighter it gets, so sand and snow stay as they are and every region keeps its own colour.
- **Every climate has its own land and plants**: ice, tundra, taiga, meadow, jungle, savanna, steppe and desert. The game finds them in the same picture, together with how far north or south a tile lies. `CLIMATES` says what each one looks like, and how much of the picture still shows.
- **A farm colours its whole tile**: brown where nobody helps you yet, red in your reach, purple when it is ready. The red is a little lighter or darker with the climate, so it stands out on snow and on sand.
- **Pollution shows.** The land next to farms is browner, up to two tiles away, and most where many of them stand together. Free them, and it turns bright and green again. `LAND.dirt` says how much.
- **A factory is almost black until you can change it**, with a little red in it. Once its Partner is an Advisor it turns bright red, only a bit darker than a farm.
- **A factory you freed stays a factory**, without the red, the fence and the smoke. Trees and bushes grow around it and up its walls.
- **What you have to tell apart differs in how light it is, not only in its hue.** That is what makes it readable at night, on a dimmed screen, and for whoever sees red and green alike. From light to dark: land, farms, factories, and factories that do not listen yet. The sea is about as dark as a farm, and blue.
- **The line around a tile is a darker shade of its own colour**, never black.
- **From far away the same colours are deeper**, so every red tile stands out on the globe, and the sea on the dark sky.
- **The arrow, the goal and the edge of your reach are gold.** The tile you stand on has a white edge.

To check a change, stand near Vienna, Kathmandu, Paramaribo and Khartoum, and run this in the browser console. You should still see at once which tiles are farms:

```js
document.documentElement.style.filter = 'brightness(.38) sepia(.35)'
```

`js/view/world/planet.js` draws all tiles at once, also for the small pictures from space in the menus (`space.js`). Coasts, waves, cloud shadows, the edges of the tiles and the light on the globe are small functions in its shader, and cost almost nothing. What stands on the tiles costs more: that is drawn around the player only, and in less detail further away (`props.js`, `shapes.js`). Butterflies and birds live on the land you freed (`life.js`).

A picture has to be ready within 16 ms for 60 pictures a second. On a computer with an Apple M4 it takes about 4 ms while you stand and 8 ms while you run, by day and by night. When a device cannot keep up, the game takes away detail step by step (`pace.js`).

Open http://localhost:8080/tools/gallery.html to see every model, every vehicle and every farmer on one page.

### Day and night

The sun goes around the planet, so it is always morning somewhere, and on the globe you see the night side with the lights of the towns. Where you are, a day takes ten minutes: one of dawn, four and a half of day, one and a half of dusk and three of night. Every visit begins in the morning. In Settings you can keep it day, evening or night.

It only changes what you see. Goals, wild places and everything else in the game follow the real clock.

- **The light is in `look.js`.** `DAY` says how long each part takes. `HOURS` says what the light is like at ten hours of the day, from the colour of the sun to the mist, and in between it changes gradually. For another moment, add an entry.
- **At night the lamps go on**, in houses, towns, vehicles and Wolfer's hand. Fireflies and crickets come out, birds and butterflies sleep.
- **A light in a model takes one word.** `glow` makes any part of it shine at night. `s.lamp([x, y, z], { size: 0.1, pool: 6 })` hangs up a lamp that also lights the ground, up to 6 units away. The light of all lamps is one small picture (`lamps.js`), so more lamps cost almost nothing.
- **The water mirrors the sky**, with a path of light below the sun and the moon (`planet.js`).
- **Shadows lie still while the sun moves** (`shadows.js`), otherwise their edges would crawl all day.

To look at one hour, run this in the browser console, and with `null` time goes on:

```js
fieldOfTiles.view.daytime.always = 18
```

## Controls

| | Mouse and keyboard | Touch |
|---|---|---|
| Move | W A S D, arrows, or drag | Drag anywhere |
| Sprint | Shift, or drag further | Drag further |
| The coloured button | E, Space or Enter | Tap it |
| Build, talk, photograph, Activism | B, G, P, T | The buttons at the bottom |
| Act on a tile, or talk with somebody | Click it | Tap it |
| Zoom, out to the globe and in on a part of it | Scroll, + and − | Pinch, or + and − on the globe |
| Look around | Right mouse button, Z and X | Turn two fingers |
| Fly, auto-walk, today | F, Q, N | Bottom right |
| Planet: what you changed, What if, questions | M | Top right |
| Travel: people and regions | V | Top right |
| Animals: rescued, and photos | R, C | Top right |
| Close a menu | Esc | Pull it down, or tap beside it |
| Menu: pause, shop, help, settings | Esc | Top right |
| Straight to the shop, help or Economy Lab | H, ?, L | In the menu |

A key works from the level that opens its button.

**North stays on top**, as on a map and on the globe. So the same push always takes you the same way, also after a flight. When you look around, the camera turns back as soon as you let go. Only next to a pole it waits until you walk away. Under Settings you can switch this off, and then it stays as you turn it.

## Tests

```bash
tools/node.sh tests/run.mjs
```

It takes a few seconds. Without Node or VS Code, open http://localhost:8080/tests/ instead. The tests are in `tests/rules/`, one file for every topic. They check the rules against the Unity numbers, so they keep passing when you use `OUR_CHANGES`.

[`tests/play.js`](tests/play.js) plays the real page through its own buttons, level-up screens and lessons included. That helps after changes to the interface.

## Good to know

- How the Unity project was translated, and what is different on purpose: [MIGRATION_PLAN.md](MIGRATION_PLAN.md).
- Progress is kept in the browser, per device. The settings can copy a save to another device. **Safari deletes it** after [seven days of use without a visit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/), but not when the game is on the home screen. On an iPhone or iPad the game says so itself.
- **Sources.** The figures on land and livestock come from Our World in Data (CC BY). Facts about animals, nature and farmers come from single studies, reports and news pages. The sizes of countries come from the World Bank, and what a car emits from the US EPA. All of them link to their page in the game, with a note when a study was small or when somebody has an interest in it. The main one, [Half of the world's habitable land is used for agriculture](https://ourworldindata.org/global-land-for-agriculture), shows 2019 as its publication date, but its figures were revised later: a [copy from 2019](https://www.weforum.org/stories/2019/12/agriculture-habitable-land/) says livestock takes 77% of farmland, the page now says 80%. The page does not say when that happened. The game uses the figures as they were on the page in December 2026. The CO₂e figure is our own calculation from published shares, and the game says so.
- **Licences.** The font is Lato (Open Font License, in `assets/fonts/OFL.txt`). The Earth colour map and land mask are baked from the textures in the Unity project. No licence is noted there, so check where they came from before a public launch. The colour map looks like NASA's Blue Marble, which is free to use, but nothing in the project confirms that.
