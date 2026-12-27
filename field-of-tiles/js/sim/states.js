/** What is on a tile right now. This is the only place where occupancy is recorded. */
export const STATE = {
  NONE: 0, // water, wild or barren land
  FARMED: 1, // animal farming
  READY: 2, // residents are convinced, waiting to be liberated
  FREED: 3, // liberated and empty
  BUILT: 4, // crops, a building or a partner
};
