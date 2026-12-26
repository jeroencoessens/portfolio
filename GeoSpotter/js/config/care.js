// Animals in your care (CONFIG.MOVEMENT.CARE: they recover with your walks).

// Rescued animals recover with your distance, then you release them (farm animals move to a sanctuary).
// Where patients come from: liberating a captive place, a farm or a symbolic scene (always, once), a
// sanctuary (one animal per sanctuary per day, on your first visit) and, now and then, a cleared area.
export const CARE = {
  CLEAR_CHANCE: 0.3,
  HOME_SLOTS: 3, // permanent care slots: this many animals recover at the same time
  NEED_M: { 1: 2000, 2: 5000, 3: 10000, 4: 10000 }, // by rarity…
  MEAL_M: 500, // …and a meal is worth this much of it
  FOSTER_USES: 3, // a foster slot is good for this many recoveries
  MAX_PATIENTS: 8, // in slots plus waiting; when it's full, a sanctuary takes the next one in…
  FULL_XP: 25, // …and you get this extra for the rescue
  RELEASE_XP: { 1: 100, 2: 250, 3: 500, 4: 500 },
  RELEASE_POLLEN: { 1: 100, 2: 200, 3: 400, 4: 600 },
};
