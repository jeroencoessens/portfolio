# GeoSpotter: every feature, in both apps

*What the game does, whether the web version and the app both do it, and where the code is on each side. What's **in** the game (places, items, rewards, what
lives where) is in [CONTENT.md](CONTENT.md), which is made from the data; every species with its picture is in `tools/species.html`. State: both at build 23, 25 Dec 2026.*

**This page is checked.** Every module of the web version has to be on it, or `python3 tools/check.py` fails; every C# file of the app has to be on it, or the app's
`Tools/sync-web.sh --check` does. So a new feature starts with a line here, and a file nobody can place doesn't stay.

✅ there, checked at a desk · 🟡 there, with the difference that's named · ⬜ not there yet · — not needed

[1. The map](#1-the-map-around-you) · [2. Where you are](#2-where-you-are) · [3. Wildlife](#3-wildlife) · [4. Places](#4-places) · [5. Stops and clearing](#5-visiting-stops-and-clearing-an-area) ·
[6. Photo game](#6-the-photo-game) · [7. Collection](#7-the-collection) · [8. Lost rolls](#8-lost-rolls-of-film) · [9. Rescue and care](#9-rescue-and-care) · [10. Walking and buddy](#10-walking-and-your-buddy) ·
[11. Stamps](#11-stamps) · [12. Bag and levels](#12-the-bag-xp-and-levels) · [13. Screens and feedback](#13-screens-menus-and-feedback) · [14. Under the hood](#14-under-the-hood) · [15. Not built](#15-not-built-yet)

## What still differs

**Everything a player can do on the web can be done in the app,** with the same rules, the same species in the same places and the same words. What isn't the same:

| | Web | App | Why, or what to do |
|---|---|---|---|
| **Hills** | real relief | flat | not ported (plan) |
| **The typeface** | M PLUS Rounded 1c | the phone's own: Apple's rounded one on an iPhone, the plain one on Android | it needs the font's files in the app (free, open licence): the owner says when |
| **Debug panel** | also hills, public transport and turning with the phone, which the app's map doesn't have | also calls any animal to you, and says which look the next one has | on a computer the web has its console for that |
| **Buzzes** at a photo, a visit, a rescue, a roll | on Android; iPhones don't let a browser buzz | none | needs a small native plugin (plan) |
| **Less motion** | follows the phone's setting | always moves | Unity doesn't know the setting; the same plugin can ask |
| **Keys** | also in the menus and while opening a roll | WASD, Q and E, + and −, Escape | a phone has none |
| **Buildings** | flat, see-through | low blocks | on purpose: they give the app's map its depth |
| **Haze** | on the map | also on what stands on it | on purpose: MapLibre's fog doesn't reach our models |
| **Models of their own** | — | five species wear one from an animal pack | only where it shows the right animal in the right colours; see the app's `Docs/ASSETS.md` |
| **The intro** | every time | until the GPS has found you once | an app doesn't ask twice |
| **Two small looks** | water has a lighter edge; on a tablet a species' picture stays while you read | not | when it's worth it |
| **Dates and numbers** | in the phone's language | in English | the rest of both is English too |
| **Walks while closed** | can't | ⬜ | the reason for the app: HealthKit (plan) |

## 1. The map around you

| What | Web | App |
|---|---|---|
| A tilted, stylised 3D map, coloured by biome, season, climate, time of day and weather | ✅ | ✅ |
| Snow and ice when it snows or freezes, frost up to 5 °C; rain and snow fall in 3D | ✅ | ✅ |
| Sky, haze and light that follow the sun and the weather | ✅ | ✅ |
| Spin with one finger (it rolls on a little), pinch along one curve from the horizon to bird's-eye | ✅ | ✅ |
| Zoom with one finger: tap, tap again and hold, then slide down to come closer or up to see further; a double tap comes one step closer | ✅ | ✅ |
| Hills | ✅ | ⬜ |
| 60 pictures a second while something moves, 30 otherwise | ✅ | ✅ |

| Web | App |
|---|---|
| `render/map-view.js`, `core/tap-zoom.js` | `Rendering/Camera/CameraRig`, `App/Input/MapInput`, `Core/Location/TapZoom` |
| `render/map-style.js` | `Rendering/Map/MapPalette`, `Rendering/Map/MapMaterials`, `Tiles/Map/MapStyle` |
| (MapLibre draws the map) | `Rendering/Map/MapRenderer`, `Rendering/Map/MapTileView`, `Rendering/Map/MeshUpload`, `Tiles/Map/TileMeshBuilder`, `Tiles/Map/TileMeshData`, `Tiles/Geometry/Clip`, `Tiles/Geometry/Earcut`, `Tiles/Geometry/Rings`, `App/Map/TileStreamer` |
| `render/three-layer.js`, `render/toon.js` | `Rendering/World/WorldView`, `Rendering/World/WorldMaterials`, `Rendering/Common/Surroundings`, `Rendering/Common/Sharpness` |
| `render/weather-fx.js` | `Rendering/World/FallingWeather` |
| `core/atmosphere.js`, `core/colour.js` | `Core/Drawing/Atmosphere`, `Core/Drawing/Rgb`, `Rendering/Common/Hex` |
| `data/atmosphere.js` | `Core/Drawing/AtmosphereData` (reads `Data/atmosphere.json`) |
| `core/world.js`, `data/world-labels.js` | `Core/World/World`, `Core/World/WorldLabels`, `Core/Common/WorldVocabulary` |
| `services/weather.js` (Open-Meteo) | `Services/Weather/WeatherService` |
| `app/environment.js`, `app/map.js` | `App/World/WorldClock`, `App/GameBootstrap` |

*Checked by* `world`, `tables` (light, colours, snow, weather codes).

## 2. Where you are

| What | Web | App |
|---|---|---|
| Your position from the GPS, smoothed: you glide, you don't jump | ✅ | ✅ |
| You on the map with a cap, a camera bag and an arrow; the circle of your reach (100 m), and how sure the GPS is | ✅ | ✅ |
| Demo mode: tap the map to walk there | ✅ | ✅ |
| A loading card until the world around you is there, 7 s at most | ✅ | ✅ |
| Intro with what the game is, privacy and credits; a clear message when location is off | ✅ | ✅ |
| What you do too fast to look around (above 3.4 m/s) says so | ✅ | ✅ |

| Web | App |
|---|---|
| `services/gps-provider.js` | `Services/Location/DeviceLocationProvider`, `Services/Location/ILocationProvider` |
| `services/sim-provider.js` | `Services/Location/SimLocationProvider` |
| `core/position-filter.js`, `core/geo.js` | `Core/Location/PositionFilter`, `Core/Geo/Geo` |
| `app/location.js` | `App/Location/PlayerLocation`, `App/Location/PlayerTracker` |
| `ui/screens.js` | `UI/Screens/ScreensView` |
| `render/player-marker.js` | `Rendering/World/PlayerMarker` |

*Checked by* `geo`, `positionFilter`, `proximity`.

## 3. Wildlife

| What | Web | App |
|---|---|---|
| Animals and plants where they'd live: by region, biome, season, time of day and weather | ✅ | ✅ |
| Really local: 60 regions in rings around you. The nearer a species' home, the more often you meet it; now and then a rare visitor; winter guests, and who leaves in winter | ✅ | ✅ |
| 739 species in 128 shapes | ✅ | ✅ |
| The same ones for everybody, without a server; new ones every half hour | ✅ | ✅ |
| Busier around stops; water birds and fish on the bank; never in water or on closed ground | ✅ | ✅ |
| Every species in its own colours, five colour skins, a size and build of its own | ✅ | ✅ |
| Everything within 2.4 km is a real model, simpler with distance; it grows into view and never flickers | ✅ | ✅ |
| A gem over what you haven't met; names only for what you know | ✅ | ✅ |
| Two types for every species, in a colour and an icon you know anywhere: what it does for the rest of nature (ten **roles**) and how to photograph it with respect (six **approaches**) | ✅ | ✅ |
| An animal out of your reach is a dark shape: you see who it is when you come close, and then it stays known. Your buddy knows its own kind from further away. Plants and mushrooms always show themselves | ✅ | ✅ |

| Web | App |
|---|---|
| `core/spawns.js` | `Core/Spawns/SpawnChunks`, `Core/Spawns/SpawnCells`, `Core/Spawns/Spawn`, `Core/Seed/SpawnGrid`, `Core/Seed/Habitat`, `Core/Seed/BiomeLookup` |
| `core/hash.js` | `Core/Seed/SpawnHash` |
| `core/skins.js`, `core/size.js`, `core/groups.js` | `Core/Seed/Skins`, `Core/Seed/Sizes`, `Core/Life/Groups` |
| `core/tile-math.js`, `core/tile-biomes.js`, `core/map-classes.js` | `Tiles/TileMath`, `Tiles/Classify/TileBiomes`, `Tiles/Geometry/EdgeBands`, `Core/Places/MapClasses` |
| `services/spawn-service.js`, `services/pace.js` | `App/Wildlife/SpawnService` |
| `services/biome-map.js`, `services/vector-tiles.js` | `Services/Tiles/BiomeMap`, `Services/Tiles/TileService`, `Tiles/Mvt/VectorTile`, `Tiles/Mvt/PbfReader` |
| `core/render-set.js` | `Core/Drawing/RenderSet` |
| `render/map-objects.js` | `Rendering/World/WorldView`, `Rendering/World/DrawnObject`, `Rendering/World/MapObject` |
| `render/model-kit.js`, `render/model.js`, `render/many.js` | `Rendering/Models/ModelKit`, `Rendering/Models/ModelMesh`, `Rendering/Models/ModelShapes`, `Rendering/Models/ModelView`, `Rendering/Models/IdleMotion`, `Rendering/Models/ManyModels`, `Rendering/Models/Copies`, `Rendering/Models/CreatureLook`, `Rendering/Models/PackModels`, `Rendering/Shapes/Shape`, `Rendering/Common/Parts` |
| `render/decals.js` | `Rendering/World/GroundMarks` |
| `core/regions.js`, `data/regions.js` | `Core/World/Regions` |
| `data/catalog.js`, which joins `data/species/everywhere.js`, `data/species/europe.js`, `data/species/asia.js`, `data/species/africa.js`, `data/species/americas.js`, `data/species/oceania.js`, `data/species/farm.js` | `Core/Catalog/Catalog` |
| `data/models.js`, which joins `data/shapes/kit.js`, `data/shapes/birds.js`, `data/shapes/mammals.js`, `data/shapes/small.js`, `data/shapes/plants.js` | `Core/Drawing/ModelData` |
| `data/types.js` | `Core/Catalog/SpeciesTypes` |

*Checked by* `hashes`, `spawns`, `skins`, `size`, `groups`, `drawing`, `openLand`, `tile`, `tables`.

## 4. Places

| What | Web | App |
|---|---|---|
| Seven kinds of stops: parks, forests, water, wild places, sanctuaries, drinking water, fully vegan food | ✅ | ✅ |
| From OpenStreetMap, the map's own tiles, and Wikipedia while OpenStreetMap is slow; one place is one place | ✅ | ✅ |
| Real places that harm animals: captive places, factory farms (verified ones only), places to bear witness at. By what they are, never by a company's name | ✅ | ✅ |
| Symbolic scenes: about three within 500 m of you, new ones every three hours, always labelled as symbols | ✅ | ✅ |
| Light beams over places where an animal waits | ✅ | ✅ |
| Nothing in water or on closed ground (military, prisons, police, government, railways, schools…) | ✅ | ✅ |

| Web | App |
|---|---|
| `core/places.js`, `core/map-classes.js`, `core/place-cells.js` | `Core/Places/Places`, `Core/Places/MapClasses`, `Core/Places/PlaceCells`, `Core/Common/Poi` |
| `core/open-land.js` | `Core/Places/OpenLand` |
| `core/scenes.js`, `core/farms.js` | `Core/Rescue/Scenes`, `Core/Rescue/Farms` |
| `services/poi-service.js`, `services/poi-sources.js` | `Services/Places/PlaceFinder`, `Services/Places/PlaceSources` |
| `services/farms.js`, `app/rescue-places.js` | `App/Places/RescueSites` |
| `app/places.js` | `App/Places/WorldObjects` |
| `core/game-state.js` | `Core/Location/GameState` |

*Checked by* `places`, `farms`, `scenes`, `openLand`, `proximity`, `tables`, `tile`.

## 5. Visiting stops, and clearing an area

| What | Web | App |
|---|---|---|
| Tap a place: its card opens full screen. Swipe across the disc to visit, or use the quick button | ✅ | ✅ |
| Film, meals and XP; then it rests for 10 minutes, and fades back | ✅ | ✅ |
| Out of reach: how far it is (and in demo mode **Walk there**) | ✅ | ✅ |
| Visit a nature stop and photograph everything around it: 3 to 5 animals come out and roam for half an hour | ✅ | ✅ |
| Dots show how far you are | ✅ | ✅ |

| Web | App |
|---|---|
| `app/stops.js`, `app/actions.js` | `App/Places/Stops`, `App/Actions/ActionRunner` |
| `core/clearing.js`, `app/clearing.js` | `Core/Clearing/Clearing`, `Core/Common/ClearingInputs`, `App/Wildlife/Clearings` |
| `ui/place-card.js` | `UI/Overlays/PlaceCard` |

*Checked by* `clearing`, `progress`, `stories`.

## 6. The photo game

| What | Web | App |
|---|---|---|
| The animal's own model in a small world of its biome, season, weather and real sun. The same spot gives the same surroundings in both apps | ✅ | ✅ |
| Tap when the rings meet: Clear, Sharp, Perfect, or a blur | ✅ | ✅ |
| Bonuses to discover: **At ease** (it never minded you), a Moment, a Close-up, Good light | ✅ | ✅ |
| It gets nervous when you come close or move fast, a shy one sooner than a tame one, and can startle. A heart shows how it feels | ✅ | ✅ |
| Plants, trees and mushrooms are studied: calm, nothing to miss | ✅ | ✅ |
| Film of three speeds, 200, 800 and 3200: a faster one forgives more | ✅ | ✅ |
| Rarely a shiny one, for you alone | ✅ | ✅ |
| A card with your photo on film, what the camera did (lens, opening, time), its two types, one line to learn from, and what it paid | ✅ | ✅ |

| Web | App |
|---|---|
| `core/photo.js`, `core/photo-session.js`, `core/exposure.js` | `Core/Photo/PhotoRules`, `Core/Photo/PhotoSession`, `Core/Photo/Exposure` |
| `app/photo.js` | `App/Observe/Observing`, `App/Observe/ObserveLook`, `App/Observe/ObserveModels`, `App/Observe/PhotoStage`, `App/Observe/PhotoRevealModel` |
| `ui/photo/photo-game.js`, `ui/photo/gestures.js`, `ui/photo/tips.js` | `App/Observe/PhotoGame`, `App/Observe/PhotoFilmRoll`, `App/Observe/PhotoGestures`, `App/Observe/PhotoTips` |
| `ui/photo/overlay.js`, `ui/photo/reveal-card.js` | `UI/Photo/PhotoView`, `UI/Photo/PhotoModels`, `UI/Photo/FocusShape`, `UI/Photo/RevealCard` |
| `render/photo/viewfinder.js` | `Rendering/Photo/Viewfinder`, `Rendering/Photo/PhotoScene`, `Rendering/Photo/PhotoSubject`, `Rendering/Photo/PhotoMaterials` |
| `render/photo/layout.js`, `render/photo/noise.js` | `Rendering/Photo/PhotoLayout`, `Rendering/Photo/PhotoMath` |
| `render/photo/sky.js`, `render/photo/weather.js`, `render/photo/textures.js` | `Rendering/Photo/PhotoSky`, `Rendering/Photo/PhotoWeather`, `Rendering/Photo/PhotoSprites` |
| `render/photo/ground.js`, `render/photo/water.js`, `render/photo/landscape.js` | `Rendering/Photo/PhotoGround`, `Rendering/Photo/PhotoWater`, `Rendering/Photo/PhotoLandscape` |
| `render/photo/scenery.js`, `render/photo/scenery-kinds.js` | `Rendering/Photo/PhotoScenery`, `Rendering/Photo/PhotoSceneryKinds` |
| `render/photo/backdrop.js` | `Rendering/Photo/PhotoBackdropStyle` |

*Checked by* `photo`, `photoSession`, `tables`, `stories`.

## 7. The collection

| What | Web | App |
|---|---|---|
| Every species is a frame of film; the kind of film says how rare it is | ✅ | ✅ |
| Two views: **My film**, in the order you like, and **Around here** (all that lives where you are or in any other region, and how far you are with it) | ✅ | ✅ |
| **Search** by name or by words that mean something, put together with signs, as in Pokémon GO: `birds & rare`, `!common`. It suggests words while you type | ✅ | ✅ |
| **Filters** at a tap: now, kinds, rarity, what you have of it, looks, season, time of day, land, role, how to photograph it. A filter writes its word in the search field; one that would leave nothing isn't there | ✅ | ✅ |
| Your last 36 photos on one strip, to look back on (on your profile) | ✅ | ✅ |
| What you don't know yet is an undeveloped frame: where and when to look, no name | ✅ | ✅ |
| A page per species: your best photo of each of six looks, its name, its two types and how rare it is. Folded up: about it, where and when, how to photograph it, this photo, the two of you | ✅ | ✅ |
| **Hold to the light:** tilt a frame, turn it over, read its back | ✅ | ✅ |
| Your own photos are kept, and made again when one is missing | ✅ | ✅ |

| Web | App |
|---|---|
| `core/collection.js`, `core/field-guide.js` | `Core/Progression/Collection`, `Core/Progression/CollectionData`, `Core/Progression/FieldGuide` |
| `core/search.js`, `data/search.js` | `Core/Progression/Search`, `Core/Progression/SearchData` |
| `data/species-info.js`, which joins `data/species/families.js` and `data/species/everywhere-info.js`, `data/species/europe-info.js`, `data/species/asia-info.js`, `data/species/africa-info.js`, `data/species/americas-info.js`, `data/species/oceania-info.js`, `data/species/farm-info.js` | `Core/Catalog/SpeciesInfo` |
| `app/album.js`, `services/photo-store.js` | `App/Album/PhotoAlbum`, `Services/Storage/PhotoStore`, `Services/Storage/Jpeg` |
| `ui/tabs/collection.js`, `ui/film.js`, `ui/page.js` | `App/Menus/CollectionBrowser`, `App/Menus/FilmFrames`, `UI/Menus/CollectionPage`, `UI/Menus/PhotoStrip`, `UI/Menus/CollectionModels`, `UI/Menus/Film`, `UI/Menus/Pictures` |
| `ui/tabs/species.js` | `App/Menus/SpeciesBrowser`, `UI/Menus/SpeciesPage` |

*Checked by* `collection`, `fieldGuide`, `stories`, `oldSaves`.

## 8. Lost rolls of film

| What | Web | App |
|---|---|---|
| Found every 5 km, at the weekly goals, with every second level, and at the first captive place you free each day; one to start with | ✅ | ✅ |
| Choose where it was lost, tear the pouch, pull out five frames; each is a negative with a clue before it develops | ✅ | ✅ |
| The light table: pick a frame up, tilt it, turn it over | ✅ | ✅ |
| Five finishes that show how rare a frame is, and one that's better for a Perfect shot | ✅ | ✅ |
| You've *seen* these, not *met* them | ✅ | ✅ |
| The odds on screen, counted with the rule itself; closing halfway loses nothing | ✅ | ✅ |
| Sounds made in code | ✅ | ✅ |

| Web | App |
|---|---|
| `core/rolls.js`, `app/rolls.js` | `Core/Progression/Rolls`, `App/Rolls/LostRolls`, `App/Rolls/FilmPrints` |
| `ui/rolls/roll-view.js`, `ui/rolls/gestures.js`, `ui/rolls/texts.js`, `ui/sound.js` | `App/Rolls/RollOpening`, `App/Rolls/RollGestures`, `App/Rolls/RollTexts`, `App/Rolls/RollSounds`, `UI/Rolls/RollView` |
| `data/film.js` | `Core/Drawing/FilmData` |
| `render/film/darkroom.js`, `render/film/studio.js` | `Rendering/Film/Darkroom`, `Rendering/Film/PortraitStudio` |
| `render/film/frame.js`, `render/film/layout.js`, `render/film/words.js`, `render/film/backdrop.js` | `Rendering/Film/FilmFrameView`, `Rendering/Film/FilmLayout`, `Rendering/Film/FilmWords`, `Rendering/Film/FilmType`, `Rendering/Film/FilmBackdrop`, `Rendering/Film/Paper`, `Rendering/Film/FlatPrint`, `Rendering/Common/PhoneFonts` |
| `render/film/stage.js`, `render/film/strip.js`, `render/film/canister.js`, `render/film/pouches.js`, `render/film/spring.js` | `Rendering/Film/FilmStage`, `Rendering/Film/RollStrip`, `Rendering/Film/Canister`, `Rendering/Film/Pouches`, `Rendering/Film/Spring` |

*Checked by* `rolls`, `inventory`, `movement`, `stories`. The design and the research behind it: [FILM-PACKS.md](FILM-PACKS.md).

## 9. Rescue and care

| What | Web | App |
|---|---|---|
| Press and hold to free an animal at a captive place, a farm (from 250 m away) or a symbolic scene | ✅ | ✅ |
| One animal a day at every sanctuary; sometimes one in a cleared area | ✅ | ✅ |
| The same animal waits there for everybody | ✅ | ✅ |
| Three care slots, more with levels and the 25 km goal; eight patients at most, then a sanctuary takes over | ✅ | ✅ |
| They heal while you walk (2, 5 or 10 km); then wild ones go back to the wild and farm animals to a sanctuary. You see them leave | ✅ | ✅ |
| A meal helps a patient along: half a km each. Only in care, because a wild animal finds its own food | ✅ | ✅ |
| Bear witness at slaughterhouses, hunting stands, fish farms and farm sheds | ✅ | ✅ |

| Web | App |
|---|---|
| `core/rescue.js` | `Core/Rescue/Rescue` |
| `app/care.js` | `App/Care/CareActions` |
| `ui/tabs/care.js` | `App/Menus/BagModels`, `UI/Menus/BagTabs` |

*Checked by* `rescue`, `movement`, `tables`, `stories`.

## 10. Walking, and your buddy

| What | Web | App |
|---|---|---|
| Walking and running count, biking half, faster nothing; only while the game is open | ✅ | ✅ |
| A signpost every km, with a small reward (every 5th a lost roll) | ✅ | ✅ |
| Weekly goals of 5, 25 and 50 km; a calendar without a streak; badges for distance and biomes | ✅ | ✅ |
| A buddy from your collection walks beside you: hearts per km, four bond levels, gifts, a sense for its own kind, calmer animals, moods | ✅ | ✅ |
| Walks while the app is closed | — | ⬜ |

| Web | App |
|---|---|
| `core/distance.js`, `core/movement.js`, `core/buddy.js` | `Core/Movement/DistanceTracker`, `Core/Movement/Movement`, `Core/Movement/MovementData`, `Core/Movement/MovementEvents`, `Core/Movement/SpeedBand`, `Core/Movement/Buddy` |
| `app/walking.js`, `app/buddy.js` | `App/Walking/Walks`, `App/Walking/BuddyWalk` |
| `render/companions.js` | `Rendering/World/Companions` |
| `ui/tabs/buddy.js`, `ui/tabs/walks.js` | `App/Menus/ProfileModels`, `UI/Menus/ProfileTabs` |

*Checked by* `distance`, `movement`, `buddy`, `stories`. The design: [MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md).

## 11. Stamps

| What | Web | App |
|---|---|---|
| A stamp for every real place you claim, by neighbourhood, village or town, and one for each of those where you only took photos | ✅ | ✅ |
| Places near you that still need one; what's resting | ✅ | ✅ |

| Web | App |
|---|---|
| `core/passport.js`, `core/areas.js` | `Core/Progression/Passport`, `Core/Places/Areas` |
| `services/area-names.js` | `Services/Tiles/AreaNames` |
| `app/stamps.js`, `ui/tabs/stamps.js` | `App/Album/Stamps`, `App/Menus/BagModels`, `UI/Menus/BagTabs` |

*Checked by* `passport`, `tables`, `stories`.

## 12. The bag, XP and levels

| What | Web | App |
|---|---|---|
| One use for everything: film for photos, meals for who's in care, lost rolls to open, pollen for flowers. Each has a limit | ✅ | ✅ |
| Pollen is a ring round your bag. At 500 it empties by itself: flowers open around you after your next photo, and animals come to them for half an hour | ✅ | ✅ |
| XP is a ring round your profile. Every level gives film and meals, every 2nd a lost roll, every 5th a care slot. Your profile shows what's next | ✅ | ✅ |
| Faster film at stops from level 3 and 6 | ✅ | ✅ |

| Web | App |
|---|---|
| `core/inventory.js`, `core/progress.js` | `Core/Progression/Inventory`, `Core/Progression/Progress` |
| `core/bloom.js`, `app/bloom.js`, `render/blooms.js` | `Core/Clearing/Bloom`, `App/Wildlife/Blooms`, `Rendering/World/OpenFlowers` |
| `app/rewards.js` | `App/Actions/Rewards` |
| `ui/tabs/items.js`, `ui/tabs/me.js` | `App/Menus/BagModels`, `App/Menus/ProfileModels`, `UI/Menus/BagTabs`, `UI/Menus/ProfileTabs` |

*Checked by* `inventory`, `progress`, `stories`.

## 13. Screens, menus and feedback

| What | Web | App |
|---|---|---|
| One style for every screen: toys. What you press is thick, round and goes down; every page has its own colour; one yellow for what you can do now; one typeface | ✅ | ✅ |
| Hardly any text on the map: season and weather, profile, bag, and one sign only when something is in reach | ✅ | ✅ |
| Full-screen menus: the bag (Collection, Items, Care, Stamps) and your profile (Me, Buddy, Walks) | ✅ | ✅ |
| "Now": the season, light and weather, what they mean, who's out, and the credits | ✅ | ✅ |
| What you earn flies to where it's kept, and the ring there fills. It's yours before it flies: tap anything and the show is over | ✅ | ✅ |
| One message at a time: big moments get a card, small ones a line | ✅ | ✅ |
| One job and at most one yellow button per screen, few words, nothing smaller than 14 px; what you don't need to play is folded up. What stays where, and why: [UI.md](UI.md) | ✅ | ✅ |
| One close button, always at the same place | ✅ | ✅ |
| Short buzzes at the big moments | 🟡 Android only | ⬜ |

| Web | App |
|---|---|
| `app/hud.js`, `ui/hud.js`, `ui/flight.js` | `App/Hud/HudPresenter`, `App/Hud/InteractionFocus`, `UI/Hud/HudView`, `UI/Hud/HudModels`, `UI/Hud/Flight` |
| `app/feedback-queue.js`, `ui/moment.js` | `App/Actions/FeedbackQueue`, `App/Actions/Async`, `UI/Overlays/OverlayView`, `UI/Overlays/OverlayModels`, `UI/Overlays/MomentCard` |
| `app/pages.js`, `ui/menus.js` | `App/Menus/MenuPresenter`, `UI/Menus/MenuView`, `UI/Menus/MenuModels`, `UI/Menus/MenuFormat` |
| `ui/pieces.js` | `UI/Pieces` |
| `ui/context-popover.js`, `data/credits.js` | `App/Menus/NowModels`, `UI/Menus/NowCard` |
| `ui/motion.js`, `ui/format.js` | `UI/UiAnimations`, `UI/Controls`, `UI/Shapes`, `UI/Palette` |
| `data/icons.js` | `Core/Drawing/IconPen`, `UI/Icons/IconElement` |
| `data/theme.js`, `data/crayons.js`, `data/words.js` | `Core/Drawing/Theme`, `Core/Common/Words` |
| `ui/status-bar.js`, `ui/device.js` (what a browser needs) | `App/ScreenDensity` |

## 14. Under the hood

| What | Web | App |
|---|---|---|
| Everything is kept on the device; an old save is brought up to date | ✅ | ✅ (with the previous version of every file next to it) |
| Every number in one file, shared by both | ✅ | ✅ |
| A debug panel: be anywhere, any season and weather, a full bag, test objects and photos, a log and a GPS track to copy | ✅ | ✅ also calls any animal; a switch in the scene takes it away |

| Web | App |
|---|---|
| `main.js`, `app/app.js` | `App/GameBootstrap`, `App/AppParts`, `App/FramePacer`, `App/AssemblyInfo` |
| `config.js`, `version.js` | `Core/Config/GameConfig`, `Core/Config/ConfigJson`, `Core/Config/GameData`, `Core/Config/BuildInfo` |
| `core/events.js` | (C# events) |
| `core/old-saves.js`, `app/saves.js`, `services/storage.js` | `Core/Saves/OldSaves`, `Core/Common/CoreJson`, `App/Saves/GameSaves`, `App/Saves/PlayerSave`, `App/Saves/SaveVersion`, `Services/Storage/JsonFileStore`, `Services/Storage/Backup` |
| `services/http.js` | `Services/Net/WebFetch` |
| (JavaScript itself) | `Core/Common/Js`, `Core/Common/CoreTypes`, `App/World/Now`, `Rendering/Common/UnityObjects` |
| `ui/debug/panel.js`, `ui/debug/template.js`, `app/debug-hooks.js` | `App/Debug/DebugPanel`, `UI/Debug/DebugView`, `UI/Debug/DebugSection`, `Services/Places/PlaceSearch` |
| `services/console-log.js`, `app/decoys.js`, `app/sample-photos.js` | `Services/Log/ConsoleLog`, `App/Debug/Decoys`, `App/Debug/SamplePhotos` |
| (`tools/`) | `Editor/Setup/`, `Editor/Checks/` |

*Checked by* `oldSaves`, `tables`, and on the web by `tools/check.py` (imports, layers, unused code, whether the data fits together).

## 15. Not built yet

| Idea | Where it's worked out |
|---|---|
| Walks with the app closed (HealthKit, then Health Connect) | [MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md), [UNITY.md](UNITY.md) |
| A garden or a home | [ROOST.md](ROOST.md) |
| Who belongs together (a peacock butterfly and its nettles, a jay and its oaks), native or brought here, sounds, tracks and signs | [DECISIONS.md](DECISIONS.md) |
| Watching without taking a photo; an exhibition of your favourites | [DECISIONS.md](DECISIONS.md) |
| Something for tomorrow: field notes, postcards from animals you let go, seasonal expeditions | [ROOST.md](ROOST.md) |
| Camera gear | [ROOST.md](ROOST.md) |
| Giving a print to a friend, then swapping | [FILM-PACKS.md](FILM-PACKS.md) |
| Comparing your collection of a region with somebody else's | [PROJECT.md](PROJECT.md#7-the-plan) |
| Lost rolls from smaller regions (Madagascar, the Galápagos) | [FILM-PACKS.md](FILM-PACKS.md) |
| Regions of their own for northern China (one with the warm south now, so Beijing has tropical butterflies) and for Antarctica (it counts as the continent it lies under) | [`data/regions.js`](../js/data/regions.js) |

In which order, and why: [PROJECT.md](PROJECT.md#7-the-plan).
