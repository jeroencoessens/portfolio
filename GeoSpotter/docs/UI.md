# The screens: one style, one job each

How every screen looks, what it's for, and what isn't on it. Read this before you put anything on a screen. What the screens do is in [FEATURES.md](FEATURES.md), why they look like this in [DECISIONS.md](DECISIONS.md), and what goes wrong in browsers in [screens.md](../.claude/rules/screens.md).

## The style: toys

The world of the game is made of small toys of painted wood. So what you press is one too: **thick, round, and it goes down when you press it.** What you can't press lies flat. You see what to do before you've read a word:

| It looks like this | So it's |
|---|---|
| **Thick:** a darker edge at its bottom | something to press. While you press it, the edge is at its top |
| **Down,** in the bright colour | what's chosen: it stays down |
| **Gold** and thick | what you can do now. One on a screen at most, or one in each row of a list that's ready; on the map, a thing in reach |
| **Flat** and cream | to read |
| **Hollow:** an edge at its top | to fill: the search field |
| **Ribbed,** half in view | a wheel, to turn with your thumb. Where it's gold something waits; its lamp lights up when you're there |
| **Dark** and flat | words over the map or a photo |
| **Film** | your photos. Nothing else is black, and nothing else has letters of its own |
| **A golden flower** with a word on it | new: a find you didn't have yet |

- **The colours are those of a walk:** ten crayons, leaf and moss, gold and amber, auburn, blossom, bramble, heather, river and lake, on cream paper. **None of them shouts:** they're about as strong as each other, and gold is the strongest, because that's the one you look for.
  Your film and the animals are the brightest things on a screen. **Every page has its own,** so you know where you are: Me is heather, Walks is river blue, the collection is green. A species has the crayon of what it does, a place that of its kind, a film that of its canister.

  | Tone | For |
  |---|---|
  | `bright` | the band of a page, what's chosen, the pebble under a pictogram |
  | `edge` | the side of something bright; what's done, of a few |
  | `deep` | words and pictograms in colour, on cream |
  | `tint` | the side of something cream; what's still empty |
  | `wash` | the page itself |

- **Words are ink,** a green so dark it's nearly black. On a dark crayon they're cream: which of the two a crayon takes is `on`, and follows from the colour itself.
- **Nothing is quite straight:** a pebble has four different corners; prints, stamps and film lie a little crooked; what comes in does it with a spring. Words and buttons are straight.
- **One typeface,** [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c) (free, SIL Open Font License): its strokes are thick and end round, like those of the pictograms. Two weights, 500 to read and 900 to see from afar;
  five sizes, 14, 17, 22, 32 and 56 px. Nothing in capitals, nothing spaced out. Film is the exception: its frames keep the narrow capitals and the typewriter numbers of a real film's edge.
- **Pictograms are thick and one colour.** What you carry is ink, and its shape tells it apart. Only film comes in three kinds that look the same, so each has the colour of its canister: 200 amber, for the day; 800 blue, for the shade; 3200 purple, for the night.

What it stays away from, because every generated page looks like that: gradients, soft shadows, see-through panels, icons in pale circles, little headings in spaced capitals, colours that mean nothing.

### To change it

**[`tools/style.html`](../tools/style.html) shows all of it on one page,** every piece in every crayon, with a knob for each colour, corner and size. It warns when words can't be read any more, and gives you the lines to keep. Both apps are made of the same four files:

| File | Has | The web's | The app's |
|---|---|---|---|
| [`js/data/screens/theme.js`](../js/data/screens/theme.js) | the crayons and who has which, corners, sizes, the typeface | `css/theme.css` (`check.py --save`) | `UI/Theme.uss` (`Tools/sync-web.sh`) |
| [`css/pieces.css`](../css/pieces.css) | what a button, a card, a fold… is made of | this file | `UI/Pieces.uss` (the same) |
| [`js/data/screens/icons.js`](../js/data/screens/icons.js) | every pictogram, as one path, and how thick its line is | this file | `Data/icons.json` (the same) |
| [`js/data/screens/words.js`](../js/data/screens/words.js) | every word on the screens and on the film (except which setting to change in which browser or phone) | this file | `Data/words.json` (the same) |

So a rounder card, another green or a thicker button is one change, for both. A sheet of one screen only says where things are.

## What comes first

The game is about collecting cute, quirky animals, finding something rare and getting further, and about what's wonderful about each of them (owner). So everything on a screen has one of four places:

| | What it is | How it looks | For example |
|---|---|---|---|
| **1. The animal** | who is it, how rare is it, is it new? | first and largest: its picture, then the four diamonds and its name | *Rare!* as the photo screen opens, the gold light on the map, the golden flower, your finest finds on *Me* |
| **2. The best thing to know about it** | one fact, and where it lives | large, on the crayon of the page, right under the name | "Foxes hunt by ear: they hear a mouse under the snow, leap up high and dive in nose first", on the card after a photo and on its page |
| **3. What's next** | what you can do now, what you're getting further with, what gets you more | thick, or a pictogram, a number or a bar; a word or two | **Keep it**, the shot list, the pair it makes, how much you've met of what lives around you |
| **4. The rest** | sizes and food, how it's doing, how the photo was taken, what you did together | under a tab, or folded up | the last card of *Facts*, *Photos*, *You two* |

- **One fact at a time,** and another one the next time you meet that animal. Who wants more taps it. It's told for the fun of it: no pop-up, no quiz, nothing you get for reading, no "did you know?".
- **The rest moves up when you can do something with it, and only then:** how to come near one that minds you (the first time you meet such an animal), what would have helped (after a smear), where and when to look (on the page of one you don't have yet). That's how you learn: it gets you a better photo or a rarer find.
- **The answer to a riddle isn't a lesson:** why two species are a pair comes in full the moment you put them together. You looked for it, so it's a find.
- **It never says what you should do.** What isn't going well comes with what helps, as something that's true, not as a task.

## Rules

1. **Every screen has one job.** What it's about is the largest thing on it. If you can't name the job in half a sentence, it's two screens.
2. **One gold button at most:** what you came for. Everything else you can press is cream. In *Care* that's every animal that's ready to go: each has its own.
3. **For everything on a screen: keep, icon, fold, move or cut.** *Keep* it when you decide something with it here and now. Make it an *icon* when you've seen it often. *Fold* it, or give it a tab, when some people want to know: how a photo was taken,
   what a place is. *Move* it when there's a better moment or place. *Cut* it when nobody would miss it.
4. **A fold says what's in it with a pictogram and two or three words, a tab in one or two.** Both stay as you left them, also on the next species.
5. **A budget of words** for the first screen of a page, on a phone of 390 × 844 (below). Names on film aren't counted: they're part of a picture.
6. **A bar is progress,** everywhere; round the profile and the flower button it's bent into a ring. Full means something happens.
7. **A number has its icon, never its unit in words:** a star and `+80`, not "80 XP earned". **What leads to what is an arrow:** footprints `800 m` → a canister, not "800 m to the next lost roll".
8. **One close button,** the round X at the bottom centre. Nothing else sits under it.
9. **What's always there is a pictogram, what you decide on has its word.** A button at the edge of the map has none; of a row of views or filters only the chosen one does. Every word that became a pictogram is still its name for a screen reader (`aria-label`); in a row of them it's its `title` too.
10. **Plain words.** No term of our own where an ordinary one will do, and no line you have to read twice.
11. **What lies next to each other, you can swipe to:** a tab, a species. It follows your finger, and the button or the arrow for it is still there. What scrolls sideways itself (the filters, a strip) keeps its own.
12. **Show it as it is.** What you aim at is as wide as what counts, the odds are counted with the rule itself, a bar is as full as it is. Never a picture that only looks like it.
13. **A colour never says it alone.** The photo's ring runs from green to red with the chance of a sharp photo; not everybody can tell those apart. So its name says how shy the animal is, the rim round its heart fills up as it gets nervous (on edge it's a "!"), and a tip says what would help.
    On the map too: what you have to tell apart (a path from grass, a dark shape from the ground) differs in **how light** it is, by day and at night.
14. **Upright only** (owner): every screen fits from the smallest phone, 320 × 568, to a tablet, 820 × 1180. There are no layouts for a phone on its side: it's asked to turn (`#upright` in `index.html`). On a computer it only has to be playable: the same pages, in the middle.
15. **A place in a list is a way to it:** tap it, the page closes and the map turns there. Never a distance with a compass point you have to work out.

## Screen by screen

*At most* is the budget of words for the first screen of a page as it opens, without what's folded up and without the names on film.

| Screen | Its one job | On it | Folded up, or one tap further | At most |
|---|---|---|---|---|
| **First screen** | start | the name, one line, **Use my location**, and a way in without it | how it works (four pictures with a line each), your privacy, who made the map | |
| **The map** | go and look | who's in reach, as one sign: its picture, on that a pictogram of what a tap does, and its name; what you look out for, with how far it is; your level, the flower with your pollen, your bag | everything | |
| **A wild corner** (the flower) | let it grow here? | what it is in one line and how long it lasts, who of the ones you look out for will come, **Let it grow** or a bar with the pollen you have; once it's open: who came, and how long still | who lives here; the shop | |
| **Now** (top left) | what's special now | season, time, weather, one sentence, **See 53 species** (what's out now) | who made the map | |
| **Photo game** | the moment | the ring that lands on its line, in the colour of your chance, with its heart on that line; one small bar with its name, how rare and how shy it is; two wheels with a lamp each; your film and your scents | another film: tap the canister; drawing a circle: a hand shows it until you've done it once; hints only in your first photos | |
| **After a photo** | savour it | the photo on film, beside the canister it came from; how rare, who it is, a fact and where it lives, and one thing you're getting further with (the pair it makes, your region, or its shot list); at the bottom what you got, and **Keep it** | how you took it: on its page | |
| **A place** | visit or free | its name, the disc, what to do or how long to wait | about this place | |
| **Profile · Me** | how far am I? | your level, what the next one brings, your twelve finest finds, six numbers, each with its pictogram: species met, pairs, stamps, at ease, your best circle, set free; in a corner the sound, on or off | the page of each number | 15 |
| **Profile · Buddy** | who walks with me? | its picture (a button to its page), its hearts, how far to the next; in a corner another buddy | what your bond brings | 15 |
| **Profile · Walks** | this week | how far, three goals with their gifts, how far to the next lost roll | the month, badges, what counts | 25 |
| **Bag · Collection** | find, and look back | the search field, the filters, your film | a species, all filters, another region | 15 |
| **Bag · Pairs** (a view of the collection) | who's the other half? | how it works in one line, how many you have of those around here; a riddle for each pair, the ready ones first | where and when to look, **Look out for it**; what a pair pays, **Put them together**; why they're a pair; the six bonds | 75 |
| **Bag · Items** | what do I have, and what can I get? | **Open** your lost rolls, the shop with your pollen and three things to buy, and how much of everything | what each thing is for, and where it comes from | 35 |
| **Bag · Care** | who needs me? | every patient with a bar and how far it still is, and one button each: **Feed**, or **Free** (a farm animal: **Home**); how many of the six places are taken; your meals, or one from the shop when you have none | where others wait for you | 35 |
| **Bag · Stamps** | where have I been? | your stamps by area | the nearest places without one | 60 |
| **A species** | who is it, and what's wonderful about it? | your photo, or itself in 3D to turn around; how rare it is, its name; *Facts*: a fact (tap for the next), where and when, *Look out for it*, its pairs, what it does, its size, food and family | *Photos*: its looks, its shot list, how to photograph it, this photo; *You two*: *Walk with it*, what you did together | 60 |
| **A lost roll** | who's on it? | the frame | what can be on it (the odds) | |

- **Me:** its first numbers fit above the round X, also on a phone with a notch.
- **A species** has 60 because a fact is the largest thing under its name. One you don't know keeps its name and its facts to itself, and says where and when to look; one you only saw on a lost roll says how to get it in 3D.
- **Pairs** may have 75: six or seven riddles fit on a screen, and a riddle is made of words. **The stamps** are mostly names: that's what they're for.

## Finding something in the collection

As in Pokémon GO's storage: type a name, or words that mean something, or press them.

| You type | You see |
|---|---|
| `fox` | everyone with a word in its name that starts with it, the Latin name too |
| `birds` · `rare` · `night` · `forest` · `hunter` · `shiny` · `only seen` | everyone who is like that. Half a word will do: `mush` finds the mushrooms |
| `birds, mammals` | either |
| `birds & rare` | both |
| `!common` | everyone but those |
| `golden` | whoever has that look; with none of those on your film, a golden eagle |

- **Three views:** *My film* (what you know, the newest first), *Region* (all that lives where you are, or in any other of the 60 regions, and how far you are with it), and *Pairs*, which has no search: there are only a few.
- **The row of buttons** under the field has what you need most: *Now* and the kinds of animals and plants. The button beside the field opens **all filters**, and the order your film lies in. Its gold button says how many species are left.
- **Every button writes its word in the field.** So one place says what you're looking at, and you learn the words by pressing them. The cross clears it.
- **No dead ends:** a filter that would leave nothing isn't there, and while you type it suggests the words it knows.
- The words are in [`js/data/collection/search.js`](../js/data/collection/search.js), the rules in [`js/core/collection/search.js`](../js/core/collection/search.js): the same in both apps.

## How it stays that way

- **`python3 tools/check.py`** refuses a font size that isn't one of the five, a colour that isn't in `theme.js` (only film, the photo game and the darkroom have light of their own), words that can't be read on their colour, a kind or role
  without a crayon, a path or an animal you can't tell from the ground on the map, a piece the app can't make, a `css/theme.css` that doesn't follow from `theme.js`, and a filter word that means two things.
- **`tools/ui-check.js`** goes through every page as a player does, swiping too, opens a place of every kind, tries every name on the map's sign, and says where there are too many words (`MOST_WORDS`), more than one gold button, type under 14 px, a word or pictogram you can hardly tell from
  what's behind it, a button without a name, something that sticks out of the screen or ends under the X, or a filter that finds nothing.
- **Raising a budget is a decision,** not a fix: write down here what the page's job became.

## Building a page

[`css/pieces.css`](../css/pieces.css) has the pieces, and [`js/ui/base/pieces.js`](../js/ui/base/pieces.js) makes the HTML of those with something in them (the app: `Pieces.uss` and `UI/Base/Pieces.cs`, with the same names):

| Class | Is |
|---|---|
| `.toy` | something to press, with one of these shapes: |
| `.btn` · `.go` · `.low` · `.wide` | a button · the gold one · a lower one, beside something · as wide as the page |
| `.round` (`.low`) | goes somewhere: profile, bag, next, close |
| `.chip` · `.tile` (`.tall`) | one of a few, or a filter (`aria-pressed`: it's down) · a card you can press (its pictogram on top) |
| `.field` | hollow: something to type or to choose |
| `.card` · `.fold` · `.row` · `.fact` | to read · folded up · a line of a list · a line with a pictogram |
| `.wonder` (`.toy .wonder`) | something worth knowing, large · a button that shows the next one |
| `.pebble` (`.low`, `.own`) · `.kind` · `.tag` (`.low`) · `.count` | a pictogram on a crayon (or an animal's own colour) · that with its word · how something is (quietly) · so many wait there: on a corner of the pictogram, with a rim in the colour behind it |
| `.portrait` · `.gift` · `.gifts` | an animal's picture · a pictogram with its number (`amount()`) · a row of those |
| `.leads-to` | what it takes → what it gives (`leadsTo()`) |
| `.bar` · `.dots` | how far · how many of a few |
| `.stack` · `.columns` · `.chips` · `.tags` | under each other · next to each other, all as wide · a row that wraps · a row of tags |
| `.tabs` · `.label` | the band of a page · words over the map or a photo |
| `.small` `.title` `.big` `.huge` · `.bold` `.quiet` | sizes and weights of type; without one it's the size to read |
| `.hue-…` | the crayon of whatever is in it |
| `.over` | over the map or a photo: toys get a darker edge |

What only film has is in [`css/film.css`](../css/film.css): a photo between its holes, its canister (`.side-can`), the golden flower (`.sticker`).

A page is a `.stack` in the crayon of `HUE_OF.page`. Need a new piece? First see whether it isn't one of these; then it goes in `pieces.css`, and on `tools/style.html`.
