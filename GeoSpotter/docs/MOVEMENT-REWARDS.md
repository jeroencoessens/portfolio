# Movement rewards: design exploration

**Status:** the web phase (§9 step 1) is **built** (5 Dec 2026): walking buddy, trail markers, weekly goals, walking calendar, distance badges, rescue & recovery from in-game distance, speed bands and the running/biking pill. The rules live in `js/core/walking/movement.js`, the glue in `js/app/walking/` and `js/app/care/`, the screens in `js/ui/walking/` and `js/ui/care/`, every number in `CONFIG.MOVEMENT`. The app has all of that too since build 20. The native phase (closed-app distance, steps, "while you were away") is its 1.0: see [PROJECT.md](PROJECT.md#7-the-plan) and [UNITY.md](UNITY.md).
**Question:** how should walking, running and biking be rewarded, both with the game open and with it closed?
**Reading tip:** this is the proposal of 4 Dec 2026. Where it says stickers, the game has a collection on film since build 17. Since build 19 every 5th signpost and the weekly goals also give lost rolls of film ([FILM-PACKS.md](FILM-PACKS.md)). Where it says berries, read **meals** (for your patients), and seed packets are gone (build 21).
What everything pays now is in [CONTENT.md](CONTENT.md).

---

## Recommendation in one minute

| Situation | Recommendation | Where it can run |
|---|---|---|
| **Walking with the game open** | A **walking buddy**: an animal from your collection walks beside you. Its bond grows with every kilometre, faster in its favourite biome. At bond levels it brings gifts and helps you spot rare wildlife. | Web prototype **now**, using our filtered GPS distance |
| **Moving with the game closed** (walking, running, biking) | **Rescue & recovery**, our pro-animal take on eggs. Liberating a captive animal or helping at a sanctuary gives you a rescued animal that needs 2, 5 or 10 km of your movement to recover. Then you **release it into the wild**, which earns a special sticker and rewards. Distance comes from the phone's health data. | **Native only** (Unity + HealthKit / Health Connect) |
| **Everyone, in or out of the game** | **Trail milestones**: a small reward every 1 km and every 1,000 steps, weekly goals (5 / 25 / 50 km), and a no-pressure walking calendar (no streak loss). | km milestones on the web now; steps and weekly goals native |
| **Running and biking** | Encourage a closed app: it's safer, and it counts anyway. Running gives full credit toward recovery and milestones; biking gives half credit by distance; vehicles give nothing. Wildlife and stops stay a walking activity. | Native |

**Why:**
- **It fits the theme.** Rescue → recovery → release replaces "hatch eggs to collect monsters" with something the pro-animal story can stand behind.
- **It fits the platforms.** A browser cannot count anything while closed, so the open-app reward (the buddy) has to work on its own, and the closed-app rewards wait for native.
- **It fits the existing loops.** The buddy feeds the collection and Observe. Recovery is fed by Liberate and sanctuary stops. Milestones pay in film, berries and pollen, which we already have.

---

## 1. Goals and principles

1. **Reward real movement**, but never punish rest days. No streak that breaks; no "you lost your buddy".
2. **Walking is the heart of the game.** Wildlife, stops and clearing need you to be there and walking. Running and biking are welcome for *progress* (recovery, milestones), not for *encounters*.
3. **Encourage putting the phone away** when running, biking or crossing roads: closed-app progress has to feel as good as open-app progress.
4. **Keep it pro-animal:** animals are companions, patients and neighbours, never prizes or fighters.
5. **Text-light main view** (the owner's HUD rule): progress shows as rings, models and bubbles; numbers live in the menus.
6. **No backend, no secrets** for as long as possible. Health data stays on the device (also required by the store rules below).

---

## 2. What the platforms allow (researched 4 Dec 2026)

### The browser (today's prototype)

- **No step API:** the Generic Sensor APIs have no step counter, and readings need a visible, focused page.
- **No background location:** Geolocation only updates "fully-active visible documents", installed PWAs included. Background Sync is Chromium-only and experimental, and is unsupported on iOS.
- **What works:** the Wake Lock (iOS Safari 16.4+, Home Screen apps 18.4+) keeps the screen on while you walk with the game open.
- **Conclusion:** a web game can only reward movement while it's open: a foreground "walk session" with our filtered GPS. A GPX import is possible but trivially forgeable, so it would be good for cosmetic rewards at most.

### iOS (native)

- **CMPedometer** (Motion & Fitness permission): steps, distance, cadence and pace. The system keeps **7 days** of history that an app can query later.
- **HealthKit** (per-type permission): `stepCount`, `distanceWalkingRunning` and `distanceCycling`.
  - Background delivery for steps arrives **at most hourly**.
  - Samples flagged `HKMetadataKeyWasUserEntered` are manual entries, so ignore them.
- **App Review:**
  - HealthKit must serve health/fitness, and the app description must say it's used.
  - Health and motion data can't be used for ads, marketing or data mining.

### Android (native)

- **Health Connect:** built into Android 14+, a Play Store app on 9–13. It has Steps, Distance, Exercise sessions (walking / running / biking), Speed and StepsCadence.
  - **History:** 30 days before the first permission grant by default.
  - **Background reads:** need a separate permission plus WorkManager.
  - **Play Store:** requires a health-apps declaration.
- **Recording API on mobile** (Play services): steps and distance on the device, no account, **10 days** of history. Recommended for Android 13 and lower.
- **Google Fit:** no new sign-ups since May 2024 and "supported until the end of 2026", so skip it.
- **Manual entries:** Health Connect flags them with `RECORDING_METHOD_MANUAL_ENTRY`.

### Pokémon GO, for reference

- **Adventure Sync:** counts km with the app closed through Apple Health / Google Fit. It needs level 5+ and location set to "Always". It can take an hour (or several) to sync, manual entries don't count, and only *part* of the distance may be credited.
- **Eggs** (2/5/7/10/12 km, community-listed) count while the app is closed when Adventure Sync is on.
- **Buddy:** 1, 3, 5 or 20 km per candy; an "excited" buddy halves that.
- **Weekly milestones** of 5/25/50/100 km: the tiers are community-documented *(unverified)*.
- **Speed caps:** never officially documented. Players complained about the old ~10.5 km/h cap *(unverified)*.

### Unity

- **No first-party HealthKit / Health Connect plugin.**
- **Input System `StepCounter`:** live in-app steps only, with no history.
- **Options:**
  - HealthBridge (both platforms; paid; maintenance *unverified*).
  - BEHealthKit (iOS only; updated Sep 2026).
  - A thin native Swift + Kotlin bridge of our own.
  - Avoid anything built on Google Fit.

### Speeds and cadence (for speed bands and anti-cheat)

- **Walking:** adults walk at ~1.2–1.4 m/s (4.5–5.1 km/h); people over 80 at ~0.95 m/s.
- **Walk-to-run switch:** ~2.0 m/s (7.2 km/h).
- **Cadence:** walking 100–130 steps/min; recreational running ~160 steps/min at 12 km/h.
- **Step length:** ~0.7–0.8 m walking, ~1.2 m running.
- **Urban cycling:** ~14–20 km/h. It produces almost no steps.

Sources are listed at the end.

---

## 3. Walking with the game open: options

### A1. Walking buddy (recommended)

You pick any species from your collection as your buddy. It appears **next to your avatar on the map** as its 3D model (the same archetype models), trotting, hopping or fluttering along.

- **Bond:** every km walked with the game open fills its bond ring. The distance per heart depends on rarity: common 1 km, uncommon 2 km, rare 3 km, very rare 5 km (Pokémon GO's 1/3/5/20 km, softened).
- **Favourite biome:** each buddy has one (its first `biomes` entry from the catalogue). Walking there doubles bond progress. This sends people to forests, water and meadows, and it's a natural use of the biome system we already have.
- **Bond levels** (e.g. 5 / 15 / 40 / 100 hearts), each unlocking something:
  1. **Gifts:** every few km it brings berries, film or seed packets. The reward bubbles fly from the buddy.
  2. **"Senses" wildlife:** spawns of its own group within 60 m get a soft shimmer, even out of reach (a gentle exception to "no info about far things").
  3. **Calmer encounters:** when it's with you, animals of its group stay calmer (a photo of them is 1.25 × surer; ×0.8 fewer escapes before build 26).
  4. **Best friends:** a special "with buddy" sticker frame for every species you photograph together.
- **Moods (no text):** a happy bounce in its favourite biome, a sleepy curl after long idle, a little heart when you observe something. One icon in the profile shows today's mood.
- **No neglect:** the buddy never leaves, never starves and never gets sad from rest days.

### A2. Walk sessions with a recap

You start a "nature walk" in the menu. The game keeps the screen awake (Wake Lock) and at the end shows a postcard: distance per biome, species seen, a small map trace, and a bonus that grows with time spent in nature biomes. It works in the browser, but it adds a mode switch and some friction. **Use it as a later layer** on top of A1 (the recap card), not as the core.

### A3. Discovery trails

Generated routes that link 3–5 nature stops (from the seed, so they're the same for everyone) with a completion reward. Strong for "where should I walk today?", but a bigger content system. **Later.**

---

## 4. Moving with the game closed: options

Steps and distance come from the health stores on app open (and optionally hourly in the background, for a notification). Everything below is credited from the last-credited timestamp, capped at 7 days, which matches CMPedometer's window.

### B1. Rescue & recovery (recommended)

**The idea:** our version of eggs, framed as care, not collection.

- **How you get patients:**
  - **Liberate** a captivity place: you rescue one of its animals (for an enclosure tagged `animal=*`, that species if it's in the catalogue; otherwise a generic "rescued" animal from the region).
  - A **sanctuary stop** visit has a chance to hand you "a patient that needs a walk".
  - A **cleared area** sometimes leaves an injured animal behind.
- **Recovery:** each patient needs **2, 5 or 10 km**, by rarity or injury, shown as a ring on a care card in the bag.
- **Care slots** (incubators):
  - **3 permanent slots** (the "home burrow"), never used up. (1 until build 15; more rescue places need more room. With 8 patients a sanctuary takes the next one in.)
  - **Foster slots** from level-ups and weekly goals, each good for 3 recoveries.
  - No paid slots: no shop in this game.
- **Release:** a small ceremony back at a matching biome (or anywhere, if that's not practical). The animal runs off into the map; you get a **"released" sticker variant**, XP, pollen and a chance at a seed packet.
- **Why it beats eggs here:**
  - The fantasy (you helped an animal recover) matches the pro-animal message.
  - It links the closed-app loop to the open-app loops (Liberate, sanctuaries, clearing).
  - Its pacing is easy to tune.

### B2. Seed pods

Seed packets (which we already hand out) are "planted" in pods that sprout after X km and become plants in a future garden. Thematic and simple, but it depends on the garden existing first. **Good second loop once the garden lands.** It could share the slot UI with B1.

### B3. Migration journeys

You join a species' migration (swallows to Africa, eels to the Sargasso Sea). Your distance moves them along a world map, with postcards at waypoints and a sticker at the end. Lovely for runners and cyclists who rack up big distances, and it's a great teaching moment. **A seasonal event layer**, not the base loop.

### Comparison

| | B1 Rescue & recovery | B2 Seed pods | B3 Migration |
|---|---|---|---|
| Theme fit | ★★★ care, release | ★★ growing | ★★★ education |
| Uses existing systems | Liberate, sanctuaries, clearing, stickers | seed packets (garden needed) | catalogue, world map |
| Pacing | 2/5/10 km per patient | per pod | long arcs (50–500 km) |
| Build cost | medium | medium (+ garden) | medium-high (art, events) |
| Recommendation | **core** | next, with the garden | seasonal events |

---

## 5. Milestones (in and out of the game)

- **Trail markers:**
  - A small reward **every 1 km** (film or berries) and **every 1,000 steps** (pollen).
  - In the game: a little signpost pops up on the map with reward bubbles, no text.
  - With the game closed, they're collected on next open as one "while you were away" bubble burst.
- **Weekly goals:**
  - **5 / 25 / 50 km**, Monday to Sunday.
  - Rewards scale: film and berries → better film and a foster care slot → a rare-sticker frame and pollen.
  - Shown as three pips on the profile ring.
- **Walking calendar:**
  - A month view of the days you walked, plus distance per biome.
  - **No streak penalty**; long walks earn a little badge on the day.
- **Lifetime distance badges:** 10, 50, 100, 500 and 1,000 km, plus per-biome badges (100 km in forests). These are the "km walked per biome" we already log.

### Suggested numbers (first pass, to tune in playtests)

| Reward | Trigger | Gives |
|---|---|---|
| Trail marker | every 1 km | 2 film or 1 berry (alternating) |
| Step bundle | every 1,000 steps | 20 pollen |
| Weekly 5 km | 5 km in a week | 10 film, 3 berries |
| Weekly 25 km | 25 km | +5 fine-grain film, 1 foster slot, 300 pollen |
| Weekly 50 km | 50 km | +3 pro film, a rare-sticker frame, 800 pollen |
| Buddy heart | 1–5 km by rarity | bond progress (+ gifts at levels) |
| Patient recovered | 2 / 5 / 10 km | 100 / 250 / 500 XP, pollen, "released" sticker |

**Daily caps** keep it sane: e.g. trail markers up to 15 km a day and step pollen up to 25,000 steps a day.

---

## 6. Running and biking

### Speed bands

These come from the research numbers; they're not copied from Pokémon GO.

| Band | Speed | Encounters & stops | Buddy / recovery / km milestones | Step milestones |
|---|---|---|---|---|
| Walking | 0.5–2.0 m/s (≤ 7 km/h) | yes | 100 % | yes |
| Running | 2.0–5.5 m/s (7–20 km/h) | no (the app shows "running? close the game, it counts") | 100 % | yes (steps are real) |
| Biking | 5.5–8.3 m/s (20–30 km/h), or `distanceCycling` / an exercise session of type biking | no | **50 %** of distance | no (few steps) |
| Vehicle | > 8.3 m/s sustained, or the OS says automotive | no | 0 % | 0 % |

### Encouraging the closed app

- **In the game:** above walking speed for over 30 s, the action button is replaced by a running-shoe icon ("Running? Pocket the phone, your km still count"). Encounters pause anyway (we already block observing above 3.4 m/s).
- **On next open:** a **"While you were away"** card shows a distance ring, steps, patients that recovered and milestone bubbles. It's the moment that makes closing the app feel rewarded.
- **Opt-in:** biking credit only applies if the player allows cycling data. It's the user's choice and keeps the permission ask honest.

---

## 7. Anti-cheat (soft, on the device)

There's no backend, so this keeps honest players honest rather than stopping determined cheaters.

- **Ignore manual entries:** iOS `HKMetadataKeyWasUserEntered`; Android `RECORDING_METHOD_MANUAL_ENTRY`.
- **Plausibility:**
  - Distance ÷ steps outside 0.3–1.6 m per step → don't credit steps.
  - Speed > 2.2 m/s with cadence < 100 → not on foot.
  - Sustained > 30–35 km/h → vehicle.
  - Cross-check the OS activity classification (CMMotionActivity, Activity Recognition) when available.
- **Caps:**
  - Daily caps on milestones and steps.
  - A 7-day catch-up window.
  - Recovery can't progress more than 25 km a day.
- **In-game GPS** (open app): the speed rules we already have, plus rejecting fixes with poor accuracy and big jumps.
- **If a backend arrives later:** server-side checks on weekly goals and leaderboards, *if* there are leaderboards. Recommendation: none; this is a cozy game.

---

## 8. Where it shows up (text-light)

- **Map:** the buddy model walks beside the avatar. Trail-marker signposts pop up at each km with reward bubbles. A soft shimmer marks wildlife your buddy senses.
- **Profile button:** the XP ring stays. A tiny paw badge shows buddy mood, and three small pips show weekly-goal progress.
- **Bag → new "Care" tab:**
  - Patient cards with recovery rings (km left), plus the slots.
  - "Release" is a big button when ready, which leads into the release ceremony.
- **Profile menu:** a buddy card (bond level, favourite biome, km together), the weekly goals, the walking calendar and lifetime badges.
- **On open:** a "while you were away" card with the distance ring, steps and recoveries, then bubbles.

---

## 9. Phased plan

1. **Web prototype (now, small):**
   - The walking buddy with in-game distance (bond, favourite biome, gifts).
   - Trail markers every 1 km of in-game walking.
   - A "Care" tab with B1 patients that recover **only from in-game km** for now. This proves the loop before native.
   - Measure: km per session, the share of km in nature biomes, buddy switches.
2. **Native (Unity) core:**
   - Read steps and distance from HealthKit / Health Connect on open (+ hourly notifications).
   - Steps milestones, weekly goals, closed-app recovery, the "while you were away" card, speed bands for running and biking.
   - A small native bridge (or HealthBridge after evaluation).
3. **Later layers:** B2 seed pods with the garden; B3 migration events; discovery trails; walk-session postcards.

---

## 10. Owner decisions (5 Dec 2026: "I agree with all your recommendations")

1. **Buddy choice:** animals only (birds, mammals, insects, spiders, snails, amphibians, reptiles); no plants, fungi or fish.
2. **Recovery source:** Liberate *always* gives a patient (the same animal for everyone at that place, seeded by the place id); a sanctuary has one patient a day, on your first visit (25 % at first; changed in build 8); a cleared area 30 %. Since build 15 factory farms and symbolic scenes count as places to liberate too.
3. **Biking:** 50 % credit for buddy, recovery and milestones; no encounters above walking pace.
4. **Weekly reset:** Monday 00:00 local time.
5. **Native app:** it exists since 8 Dec 2026 (docs/UNITY.md); reading health data is still to come.

### What the web build does differently from the proposal

- **Weekly goals, the calendar and badges are already in the web build** (the proposal had them native-only); they count in-game distance.
- **Demo-mode walking counts** too, so the loop can be tried at a desk. Remove that in a release build.
- **No step milestones** (no step API in browsers) and **no "while you were away" card** (nothing to count while closed).
- **Rarity 4 patients need 10 km** like rarity 3 (the proposal had 2 / 5 / 10 km for three tiers).
- **Foster slots** come from every fifth level and the 25 km weekly goal; each is good for 3 recoveries.
- **Instead of a "rare-sticker frame"** the 50 km goal gives two lost rolls of film, next to the fastest film (build 19); the 5 and 25 km goals give one each, and so does every 5th signpost.
- **A meal** helps a patient along as much as walking 500 m (build 21).
- **Recovery has no 25 km/day cap** yet (in-game distance only, so it's not needed until native).

---

## 11. What to measure in playtests

- **Do people walk further or to different places?** Distance per active day, the share of km in nature biomes vs a baseline week (the Walk to Build test).
- **Does closing the app feel rewarded?** "While you were away" card views, and whether runners keep using the game.
- **Buddy attachment:** how often players switch buddy, and how long they keep one.
- **Pacing:** time to the first recovery (target: within the first two walks), weekly-goal completion rates (target: most players hit 5 km, a third hit 25 km).

---

## Sources

- Web: [MDN Sensor APIs](https://developer.mozilla.org/en-US/docs/Web/API/Sensor_APIs), [W3C Generic Sensor](https://www.w3.org/TR/generic-sensor/), [W3C Geolocation (ED)](https://w3c.github.io/geolocation/), [MDN Periodic Background Sync](https://developer.mozilla.org/en-US/docs/Web/API/Web_Periodic_Background_Synchronization_API), [PWA on iOS notes](https://firt.dev/notes/pwa-ios/), [MDN Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)
- iOS: [CMPedometer](https://developer.apple.com/documentation/coremotion/cmpedometer), [CMPedometer history (7 days)](https://developer.apple.com/documentation/coremotion/cmpedometer/querypedometerdata(from:to:withhandler:)), [HealthKit authorisation](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data), [HealthKit background delivery](https://developer.apple.com/documentation/healthkit/hkhealthstore/enablebackgrounddelivery(for:frequency:withcompletion:)), [HKMetadataKeyWasUserEntered](https://developer.apple.com/documentation/healthkit/hkmetadatakeywasuserentered), [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Android: [Health Connect get started](https://developer.android.com/health-and-fitness/guides/health-connect/develop/get-started), [data types](https://developer.android.com/health-and-fitness/guides/health-connect/plan/data-types), [reading data](https://developer.android.com/health-and-fitness/guides/health-connect/develop/read-data), [Recording API](https://developer.android.com/health-and-fitness/recording-api), [Google Fit end of service](https://developer.android.com/health-and-fitness/guides/health-connect/migrate/fit-apis-end-of-service), [Activity transitions](https://developer.android.com/develop/sensors-and-location/location/transitions)
- Pokémon GO: [Adventure Sync help](https://scopelyexplore.helpshift.com/hc/faq/15-adventure-sync/), [Incubators](https://scopelyexplore.helpshift.com/hc/faq/1118-incubators-hatching-pokemon-eggs/), [Buddy Adventure tips](https://www.pokemon.com/us/strategy/tips-to-make-the-most-of-buddy-adventure-in-pokemon-go), [Adventure Sync tiers (community)](https://serebii.net/pokemongo/adventuresync.shtml)
- Unity: [Apple Unity plugins](https://github.com/apple/unityplugins), [Input System sensors](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.8/manual/Sensors.html), [HealthBridge](https://www.fab.com/listings/aa269bb2-ab71-431c-a35b-0b635c12700f), [BEHealthKit](https://marketplace.unity.com/packages/tools/integration/behealthkit-39962)
- Speeds: [walking speed norms](https://www.physicaltherapy.utoronto.ca/sites/default/files/assets/files/11walking-speed-age-and-sex-specific-normative-values-final.pdf), [walk–run transition](https://pubmed.ncbi.nlm.nih.gov/16286854/), [cadence thresholds](https://link.springer.com/article/10.1186/s12966-019-0769-6), [running cadence](https://pmc.ncbi.nlm.nih.gov/articles/PMC7450991), [urban cycling speeds](https://arxiv.org/pdf/2406.10069)
