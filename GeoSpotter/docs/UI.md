# The screens: one job each

What every screen is for, what's on it and what isn't. Made in build 21, when the owner found the game "very busy with a lot of tiny texts". Read this before you put anything on a screen.
What the screens show is in [FEATURES.md](FEATURES.md); why it went this way in [DECISIONS.md](DECISIONS.md).

## Rules

1. **Every screen has one job.** What it's about is the largest thing on it. If you can't name the job in half a sentence, it's two screens.
2. **For everything on a screen: keep, icon, move or cut.** *Keep* it when you decide something with it here and now. Make it an *icon* when you have seen it often (film, a star, a heart). *Move* it when there's a better
   moment or place: a fact belongs on the animal's page, a hint where you need it. *Cut* it when nobody would miss it.
3. **Six sizes of type** (`--f-label … --f-huge` in `css/base.css`). The smallest is 12.8 px: what doesn't fit at that size doesn't belong there.
4. **A budget of words** for the first screen of a page, on a phone of 390 × 844 (the table below). What's cut can be one tap away, folded up (`<details class="fold">`).
5. **It looks like what it is.** Raised, with a hard bottom edge: you can press it (`.btn-game`, `.btn-round`, `.btn-white`, `.btn-pill`). Flat: it tells you something. Gold: you can do this *now*, never something you can't.
6. **A ring is progress,** everywhere: your level round the profile, pollen round the bag, a patient getting better, this week's walk. Full means something happens.
7. **A number has its icon, never its unit in words:** a star and `+80`, not "80 XP earned".
8. **A type is a chip** (`ui/types.js`): the role in its own colour, the approach in the grey of a camera. Nothing else looks like that.
9. **One close button,** the round white X at the bottom centre. Nothing else sits under it.
10. **A picture that's a control says so to a screen reader** (`aria-label`): every word that became an icon is still there for who can't see it.

## Screen by screen

*Before* and *now* are the words on the whole page, with the same collection in build 20 and 21. *At most* is the budget for its first screen.

| Screen | Its one job | On it | One tap further | Cut, or moved | Before → now | At most |
|---|---|---|---|---|---|---|
| **The map** | go and look | who's in reach and what to do; your level, your bag | everything | the weekly dots under your profile, what a photo costs, "GPS" when all is well | | |
| **Where and when** (top left) | what's special now | season, time, weather, one sentence, the shapes around you | whose map it is | two of the three sentences, the climate zone, the hemisphere, the region | | |
| **Photo game** | the moment | the rings, its heart, sparkles, the camera's mode, your film, zoom | | the berry, the landscape's name, the white flash, the sun when it's down; hints stop after a dozen photos | | |
| **After a photo** | savour it | the photo on film, who it is, its two types, one line, what you got | its page | the Latin name, the group, how rare, its size, how often you've seen it, the bonuses in words | | |
| **A place** | visit or free | the disc, what to do or how far, what this place is | | what you got: that flies to where it's kept, when the card has closed | | |
| **Profile · Me** | how far am I? | your level and what the next one brings, six numbers that lead to their page | those pages | eleven of seventeen counters, XP in all | 59 → 25 | 35 |
| **Profile · Buddy** | who walks with me? | its picture, hearts, the four things your bond brings | its page, another buddy | the level in words, a second bar, the distance together, three of the four explanations | 61 → 20 | 40 |
| **Profile · Walks** | this week | the ring to the next goal, three goals with their gifts, the month, badges | | the bar under the goals, how counting works (only in your first kilometre) | 130 → 46 | 50 |
| **Bag · Items** | what can I do with it? | pollen's ring, the roll to open, a ring per thing you carry | | what they do in whole sentences, the maximum in numbers, berries, seeds | 100 → 47 | 60 |
| **Bag · Care** | who needs me? | every patient with its ring and a meal to give | | burrows and foster places in words, where to find rescues (the beams do that), a card for everybody who waits | 139 → 65 | 70 |
| **Bag · Stamps** | where have I been? | postmarks, stamps by area, the nearest without one | | three facts on top, how often you've been somewhere, places and species per area, how clearing works | 130 → 73 | 60 |
| **Bag · Collection** | look back | your last photos on one strip, how many met and at ease, every frame | a species, a group, a role | the statistics card, the words under the filters | | 70 |
| **A species** | who is it? | your photo, its two types with one line each, one fact, size, food, how it's doing, where and when | this photo, more about it, the two of you | ten rows of numbers, all of them folded | 283 → 100 | 100 |
| **A lost roll** | who's on it? | the frame | the odds | the price in pollen | | |

The collection has as many words as you have photos, so only its first screen counts: 63.

## How it stays that way

- **`python3 tools/check.py`** refuses a font size that isn't one of the six.
- **`tools/ui-check.js`** goes through every page like a player does and tells which one says too much (`MOST_WORDS`), has type under 12.8 px, sticks out of the screen, ends under the X, or has a button without a name.
- **Raising a budget is a decision,** not a fix: write down here what the page's job became.

## Building a page

`js/ui/tabs/parts.js` has the pieces: `hero` (what it's about, large), `goals` (a row of things to reach), `headCard` (the same small, above a list), `ring`, `rewardIcons`, `stat`. Its colours and sizes come from
`css/base.css`; `.small-print` is for what has to be said but not read (whose map it is).
