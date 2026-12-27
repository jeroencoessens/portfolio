# GeoSpotter: ideas that aren't built

*What was worked out and not built, so that somebody can start on it: what it is, what it needs, what's known, and what speaks against it. At the end: what was turned down.*

*What the game does now is in [FEATURES.md](FEATURES.md), what comes next and in which order in [PROJECT.md](PROJECT.md#7-the-plan), why things are as they are in [DECISIONS.md](DECISIONS.md).*

Nothing here is decided, unless it says (owner). Whatever you build keeps to what never changes: one use for each thing you carry, one job for each screen, nothing that expires, no streaks, nothing for money, and never telling people what to do. A new system feeds the loop or takes the place of another. *(unverified)* = it couldn't be confirmed. *(summary)* = read in a search result only. S, M, L = how big it is.

## 1. Walks while the app is closed (L, app only)

**What it is.** You put the phone in your pocket and walk. When you open the app it reads how far you went since last time, and gives that to the same rule as a walk with the game open (`Movement.credit`: metres, how you moved, when). Patients get better, your buddy gets hearts, signposts and goals count, and one card says what happened while you were away. Photos and stops still need you there. It's the reason for the native app ([UNITY.md](UNITY.md#2-what-only-native-can-do)).

**Decided (owner):** running counts in full, biking half, and no meetings with animals faster than a walk.

**What's known** (Dec 2026, sources at the end):

| Where | What it can do |
|---|---|
| **A browser** | nothing while closed. No step counter; sensors and location only for a page you're looking at, also for an installed web app; background sync is experimental, Chromium's only. A wake lock keeps the screen on (iOS 16.4, from the home screen 18.4) |
| **iPhone, `CMPedometer`** | steps, distance, cadence and pace, **of the last 7 days**, with the permission for Motion & Fitness |
| **iPhone, HealthKit** | `stepCount`, `distanceWalkingRunning`, `distanceCycling`, a permission for each. In the background at most once an hour. Typed in by hand: `HKMetadataKeyWasUserEntered` |
| **Apple's rules** | the app has to serve health or fitness, and its description must say so. Never for ads, marketing or data mining |
| **Android, Health Connect** | part of Android 14 and up, an app from the store on 9 to 13. Steps, distance, exercise (walking, running, biking), speed, cadence. 30 days back from the first permission; reading in the background is a permission of its own (with WorkManager). Typed in by hand: `RECORDING_METHOD_MANUAL_ENTRY`. The Play Store wants a declaration for health apps |
| **Android, Recording API** | steps and distance on the phone itself, no account, 10 days back. Advised for Android 13 and older |
| **Google Fit** | don't: no new sign-ups since May 2024, supported until the end of 2026 |
| **Unity** | nothing of its own for either. `StepCounter` in its Input System only counts while the app is open. [HealthBridge](https://www.fab.com/listings/aa269bb2-ab71-431c-a35b-0b635c12700f) does both (paid; is it maintained? *unverified*), [BEHealthKit](https://marketplace.unity.com/packages/tools/integration/behealthkit-39962) only iOS (updated Sep 2026). Or a thin bridge of our own in Swift and Kotlin |

**How it could work**

- Read when the app opens, from the last time it was credited, at most 7 days back. Hourly in the background only for a notification.
- The phone counts anyway, so nothing of ours has to run: no GPS, so nothing extra for the battery, and location *while using the app* is enough.
- Signposts you passed come as one burst, not as a card each.
- Steps too? The first thought was 20 pollen for every 1,000, for 25,000 a day at most.
- Biking only counts if somebody shares that data.
- Running with a closed app is safer. So say that it counts, and make coming back feel good.
- Health data stays on the phone.

**How people move**

| | Speed | Steps | Counts |
|---|---|---|---|
| Walking | up to 2.0 m/s; most adults 1.2 to 1.4, over 80 about 0.95 | 100 to 130 a minute, of 0.7 to 0.8 m | all |
| Running | 2.0 to 5.5 m/s | some 160 a minute at 12 km/h, of about 1.2 m | all |
| Biking | in a city 14 to 20 km/h, **as fast as a runner:** so go by what the phone says it was, not by speed | hardly any | half |
| A vehicle | above 8.3 m/s | | nothing |

**Against cheating,** softly, because there's no server: leave out what's typed in. No steps when distance divided by steps is outside 0.3 to 1.6 m. Faster than 2.2 m/s with fewer than 100 steps a minute isn't on foot. More than 30 to 35 km/h for a while is a vehicle. Ask the phone what it thinks it was (`CMMotionActivity`, Activity Recognition). At most 25 km a day for patients, and 15 signposts.

**In Pokémon GO** Adventure Sync reads Apple Health or Google Fit, from level 5, with location on *always*. It can take hours, leaves out what's typed in, and may count only a part. Weekly goals of 5, 25, 50 and 100 km *(unverified)*. Its speed limit was never published; players speak of 10.5 km/h *(unverified)*.

**What speaks against it:** a native part per system that has to keep working, the reviews of both stores, and an Apple developer team. Walking in demo mode must be off by then.

**What to find out:** does closing the app feel rewarded? Is the first patient well within two walks? Do most players reach 5 km a week, and a third 25?

## 2. Together

### Comparing two collections (S)
A page of your region as one picture or a code, next to somebody else's: what you both have, what only one has, whose otter is larger. Every region has its own wildlife, so two players in two countries have different collections with a part in common. What's on a frame is enough: species, look, size, film. No accounts needed; a code has the same catch on an iPhone as a print, below.

### Giving a print, later swapping (M)
From one negative you can make as many prints as you like, so giving costs nothing and there's nothing to cheat. Who gets one has *seen* the species, not met it.
- **How:** a link or a QR code with the species, look, size and film. Never a place, a time or free text: that keeps it private, and nobody has to moderate.
- **The catch:** a game on the iPhone's home screen doesn't share its save with Safari ([WebKit bug 181849](https://bugs.webkit.org/show_bug.cgi?id=181849)), and that's where a link opens. It works best in the app, with universal links.
- **Swapping,** where both lose something, needs accounts and a server. In Pokémon TCG Pocket trading was so restricted at first that it was rebuilt. Wait until people ask for it.

### A photo to a friend, brought by your buddy (L)
It travels at the real speed of its species and arrives in real time: the heart of the app Roost, with our animals. It needs accounts, delivery, moderation, and care for minors. Roost is for 13 and up with a parent's permission until 15, matches pen pals only within three age groups, reads every letter to a pen pal before it's delivered, allows no photos, links or exact places in them, and shows only your city (Dec 2026).

## 3. Stories, for who wants them

Under a tab like whatever there's more to read, and every sentence needs a source and a person who checked it. The tone: two sentences on a screen, words a child of ten knows, no guilt, no gore, no real cases, no culprits. To notice whether they work, ask five to ten players before and after two weeks: name five wild animals from around here, what threatens one of them, what can you do?

### Lost rolls with a story (S to M, mostly writing)
One lost roll in so many has five frames that belong together, with a sentence on each as it comes out. On the light table you read it back. The pouch, the film and the table are there. It suits who collects: people like the cards of LIFE TCG for animals they had never heard of, facts that stick, and a rare card that's rare for a reason. With another card game, Phylo, players remembered more about ecology.
- *They came back:* the Iberian lynx (62 grown animals in 2001, 648 in 2022, and in 2024 from endangered to vulnerable: [IUCN](https://www.iucn.org/press-release/202406/iberian-lynx-rebounding-thanks-conservation-action-iucn-red-list)), the European bison, the beaver, the Arabian oryx, the crested ibis.
- *One old oak:* the oak, the jay that plants it, the beetle in its dead wood, the fungus at its foot, the owl in its hollow.
- *Far from home:* the ginkgo, the dawn redwood and the horse chestnut stand in your park, and are threatened where they come from.
- Also: *The night shift*, *Everybody's lunch* (who lives off nettles), *Who cleans up?*

Three rolls are about 15 sentences. To solve: a fixed set of five against the rule that every roll has something new for you.

### Your patient's story, and a postcard (M)
Four moments of two sentences: why it came in (always as a symbol), halfway, the evening you let it go, and some days later a postcard of it out there. The tone, in an example nobody checked: *At dusk the box opens. It sniffs, and goes.* The postcard can be a journey: a swallow flies its real route, a hedgehog wanders to the nearest big park. Where it is follows from when you let it go, how fast its kind is and a list of places per kind, so it needs no server. Roost shows that people like to look where their bird is. It keeps a bond after letting go, without keeping the animal. Needs some 40 sentences, and routes per kind.

### Your buddy's year (M, writing)
Every bond level opens a chapter: five frames with a sentence or two each, with your own buddy in that season. The photo scene can draw any animal in any season, weather and light, so the pictures cost nothing. About 120 words a chapter: the longest reading in the game, for who chose this animal to walk with. Start with the ten animals that are chosen most. The levels have perks already, so it comes on top.

## 4. A reason to come back

### Guests of the season, and expeditions (M)
Small: tell when a seasonal visitor is here (the waxwings!), by nature's own calendar. Larger: two to four weeks with their own species (spring migrants, autumn fungi), a few goals (photograph five migrants, walk 20 km in wetlands) and a stamp. The world is seeded, so everyone gets the same without a server; a goal for all players together needs one. Roost's expedition to Heard Island (20 Sep to 18 Oct 2026) had 73,000 of the 630,000 people who got a message (its own figures). **Against it:** what ends, you can miss, and nothing here expires. So rather what comes back every year.

### Three small things a day (S)
Photograph a bird, visit two stops, walk 1 km: the same for everyone in a region. A finished day fills a page of a week's journal, and 3, 5 or 7 pages give something. A missed day costs nothing. **Against it:** daily quests count for the PEGI age rating since 2026 (osborneclarke.com), and the weekly goals do this already, without a day you can miss. *Field notes*, its first name, is what the facts about a species are called now.

### Migration journeys (M to L)
You travel along with a species: swallows to Africa, eels to the Sargasso Sea (there's no eel in the catalogue yet). Your km move them over a map of the world, 50 to 500 km long, with a postcard at every stop. For runners and cyclists who go far, so it needs walks with the app closed first, and a map and pictures of its own.

## 5. Something that stays

### A place you bring back (L)
You choose one green stop near home. The pollen you give it stays: grass, then flowers, a hedge, a pond, an old tree. Every step brings who needs it, for you alone, and after a year there's a before and an after on one strip of film. Try it on paper first: what does it cost, and what does somebody without a park nearby do? It would compete with the wild corner, which is what pollen is for now.

### A garden or a home, and seed pods (M to L)
A garden that grows over days, a den where your patients rest, or a house built from what each kind of land gives you. Seed pods belong to it: plant one, and it sprouts after so many km. **Against it:** it's a second game next to the walk, and takes the eye off what's outside. Needs, workshops and trading are probably another game altogether. Seeds were in the game once, without a garden, and nobody understood what they were for. Roost replaced its care game with a room to decorate, and some people missed the old one.

## 6. Smaller ones

- **A postcard of your walk:** distance per biome, who you met, a line on a map. Works in a browser. As a card after any walk, not as a mode you have to switch on.
- **Trails:** a route past three to five nature stops, from the seed, so the same for everyone. It answers where to walk today, but it's a system of its own.
- **Camera gear:** a lens (8 % more room on the ring per level), a steady grip (a 6 % slower ring), quiet shoes (nerves rise 12 % slower). It was meant to give pollen a use. Pollen has one now, and films, scents and the way each species wants to be photographed do what gear would do. It would need a currency of its own.
- **Watching without a photo; an exhibition of your favourites.** Both say that a photo, or none, is enough. First see whether *At ease* does.
- **What helps, from the other side:** a page for a thing that helps, with the animals on *your* film it's good for. Twelve were listed, all free, safe and small enough for one person: a corner left wild, no poison in the garden, a gap in the fence, a shallow dish of water, lights off at night, the dog on a lead in spring, staying on the path, planting what grows wild here, eating more plants, taking litter home, never buying a wild animal, slowing down at dusk. Every species would have to point to what helps it. It may only tell, never ask.
- **More about a species:** native or brought here, tracks and signs, its sound. xeno-canto has bird song, but needs a key, and its licences are Creative Commons or non-commercial (Nov 2026).
- **The animal a cage says it holds:** some enclosures on OpenStreetMap name it (`animal=…`). It could be the one that waits there, if we have that species.
- **More stamps:** countries, biomes, a badge for a whole group (all birds of a park).
- **Lost rolls from smaller regions,** like Madagascar and the Galápagos.
- **A finish that says how threatened a species is,** once a person has checked every status. LIFE TCG prints its shiny cards in a number that fits how many of the animal are left, and the stars of The Creature Cards follow its status.
- **Symbolic scenes that fit the region:** more trucks near slaughterhouses, more nets near fishing ports. Needs data per region.
- **Seen near you:** a page with what people really saw around you, from iNaturalist, next to the game's own world. Its limits are in [DECISIONS.md](DECISIONS.md#5-species); observers need a credit.
- **Your own real photo as a keepsake,** beside the frame. Nothing recognises it. No faces, and the position taken out.
- **Vibration in the app:** the tear of a pouch, the clicks of the film, a flower that lands. On an iPhone it needs a small plugin.
- **A narrow font for the words on film,** the same on every phone: Barlow Condensed for example (open source, check the licence).

## 7. Turned down

| What | Why |
|---|---|
| **A promise** (*leave the leaves under the hedge this week?*) | it's the game telling you what to do, and as soon as it pays, people say yes for the pay. The research is mixed: a [review](https://eld.bl.uk/catalog/100176939518_0x000001) finds that promises change what people do, about saving energy it [isn't clear](https://frontiersin.org/articles/10.3389/fpsyg.2022.967318/full) *(summary)* |
| **At risk here:** a list of the threatened species around you to work through | the same. It would also need a list per region, not the world's |
| **Notes that open one by one** | what there is to read is never locked. The shot list came in their place |
| **Quizzes, a counter of what's dying out, real cases of real animals** | nothing to pass or fail, no guilt, no gore |
| **A button to donate** | money, and Apple's rules. A link at most |
| **Paid random boxes** (Roost sells packs of birds for $0.99 to $9.99) | nothing here costs money, and anything random for money is a loot box |
| **Streaks that reset, energy that refills** (Roost: one training per six hours) | they punish rest and pause the fun. Walking is our energy |
| **Leaderboards, weekly contests** | they don't suit a calm game, and without a server nobody can check them |
| **Pictures made by AI** | what people criticise most about Roost |
| **A new system on the main screen** | clutter is the next thing they criticise. It lives in a menu, with an icon at most |
| **A walk read from a GPX file** | anybody can write one |
| **Lost rolls for pollen, a lure for everyone, recognising plants with AI** | [DECISIONS.md](DECISIONS.md) |

## 8. Sources

Read in Dec 2026.

- **Browser:** [sensors (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Sensor_APIs), [Generic Sensor (W3C)](https://www.w3.org/TR/generic-sensor/), [Geolocation (W3C)](https://w3c.github.io/geolocation/), [periodic background sync (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Periodic_Background_Synchronization_API), [web apps on iOS](https://firt.dev/notes/pwa-ios/), [wake lock (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)
- **iOS:** [CMPedometer](https://developer.apple.com/documentation/coremotion/cmpedometer), [its 7 days](https://developer.apple.com/documentation/coremotion/cmpedometer/querypedometerdata(from:to:withhandler:)), [HealthKit permissions](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data), [background delivery](https://developer.apple.com/documentation/healthkit/hkhealthstore/enablebackgrounddelivery(for:frequency:withcompletion:)), [entered by hand](https://developer.apple.com/documentation/healthkit/hkmetadatakeywasuserentered), [App Review](https://developer.apple.com/app-store/review/guidelines/)
- **Android:** [Health Connect](https://developer.android.com/health-and-fitness/guides/health-connect/develop/get-started), [its data](https://developer.android.com/health-and-fitness/guides/health-connect/plan/data-types), [reading it](https://developer.android.com/health-and-fitness/guides/health-connect/develop/read-data), [Recording API](https://developer.android.com/health-and-fitness/recording-api), [the end of Google Fit](https://developer.android.com/health-and-fitness/guides/health-connect/migrate/fit-apis-end-of-service), [activity transitions](https://developer.android.com/develop/sensors-and-location/location/transitions)
- **Unity:** [Apple's plugins](https://github.com/apple/unityplugins), [sensors of the Input System](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.8/manual/Sensors.html)
- **Pokémon GO:** [Adventure Sync](https://scopelyexplore.helpshift.com/hc/faq/15-adventure-sync/), [eggs](https://scopelyexplore.helpshift.com/hc/faq/1118-incubators-hatching-pokemon-eggs/), [buddy](https://www.pokemon.com/us/strategy/tips-to-make-the-most-of-buddy-adventure-in-pokemon-go), [weekly goals (players)](https://serebii.net/pokemongo/adventuresync.shtml)
- **Speeds:** [walking by age](https://www.physicaltherapy.utoronto.ca/sites/default/files/assets/files/11walking-speed-age-and-sex-specific-normative-values-final.pdf), [from walking to running](https://pubmed.ncbi.nlm.nih.gov/16286854/), [cadence of walking](https://link.springer.com/article/10.1186/s12966-019-0769-6), [of running](https://pmc.ncbi.nlm.nih.gov/articles/PMC7450991), [cycling in cities](https://arxiv.org/pdf/2406.10069)
- **Roost** (a messaging app in which birds carry your message over the real distance; over a million users in Sept 2026, its own figure): [App Store](https://apps.apple.com/us/app/roost-social/id6746680855), [FAQ](https://roostsocial.app/faq), [pen pals](https://roostsocial.app/pen-pals), [press kit](https://roostsocial.app/press), [TechCrunch](https://techcrunch.com/2026/07/08/slow-cial-app-roost-forces-you-to-slow-down-to-the-speed-of-a-carrier-pigeon/), [GamesBeat](https://gamesbeat.com/roost-social-flies-to-250000-users-by-slowing-messaging-down/), [The Nod](https://thenodmag.com/content/roost-social-app-messaging-virtual-birds-pen-pals)
- **Card games:** lifetcg.com/pages/faq, taclaco.com/blogs/life-tcg-guide, labnews.co.uk/article/2097812, science.ubc.ca/news (Phylo), thecreaturecards.com, pokemon.com/uk/pokemon-news and dena.com/intl/news/4758 (trading in TCG Pocket)
