/** The guardians, and the vehicles they give you. */

export const VEHICLE_KINDS = {
  boat: { name: 'Boat', about: 'Fast on water, when you sprint.' },
  bus: { name: 'Bus', about: 'Fast on land, when you sprint.' },
  plane: { name: 'Plane', about: 'Flies anywhere, but helps no tiles from the air.' },
};

/** The models have the same names, see vehicles.js. */
export const VEHICLES = {
  sailboat: { kind: 'boat', name: 'Sailing boat' },
  camper: { kind: 'bus', name: 'Camper van' },
  sportplane: { kind: 'plane', name: 'Sport plane' },
  matatu: { kind: 'bus', name: 'Matatu' },
  felucca: { kind: 'boat', name: 'Felucca' },
  biplane: { kind: 'plane', name: 'Biplane' },
  junk: { kind: 'boat', name: 'Junk' },
  rickshaw: { kind: 'bus', name: 'Auto rickshaw' },
  outrigger: { kind: 'boat', name: 'Outrigger' },
  bushplane: { kind: 'plane', name: 'Bush plane' },
  schoolbus: { kind: 'bus', name: 'School bus' },
  camioneta: { kind: 'bus', name: 'Camioneta' },
  riverboat: { kind: 'boat', name: 'River boat' },
  skiplane: { kind: 'plane', name: 'Ski plane' },
};

/** Each gives you a vehicle once the farms around them are free. */
export const GUARDIANS = [
  { id: 'spain', name: 'Guardian of the Meseta', region: 'europe', lat: 40.3, lon: -5.3, vehicle: 'sailboat' },
  { id: 'sweden', name: 'Guardian of the North', region: 'europe', lat: 58.8, lon: 15.3, vehicle: 'camper' },
  { id: 'ukraine', name: 'Guardian of the Steppe', region: 'europe', lat: 49.4, lon: 31.7, vehicle: 'sportplane' },
  { id: 'rift', name: 'Guardian of the Rift Valley', region: 'africa', lat: -0.3, lon: 36.1, vehicle: 'matatu' },
  { id: 'nile', name: 'Guardian of the Nile', region: 'mena', lat: 13.2, lon: 32.7, vehicle: 'felucca' },
  { id: 'altai', name: 'Guardian of the Altai', region: 'siberia', lat: 51.5, lon: 85.5, vehicle: 'biplane' },
  { id: 'yangtze', name: 'Guardian of the Yangtze', region: 'eastasia', lat: 30.7, lon: 111.3, vehicle: 'junk' },
  { id: 'deccan', name: 'Guardian of the Deccan', region: 'southasia', lat: 17.4, lon: 77.5, vehicle: 'rickshaw' },
  { id: 'borneo', name: 'Guardian of Borneo', region: 'seasia', lat: 0, lon: 113.5, vehicle: 'outrigger' },
  { id: 'outback', name: 'Guardian of the Outback', region: 'oceania', lat: -24.5, lon: 134, vehicle: 'bushplane' },
  {
    id: 'plains', name: 'Guardian of the Great Plains', region: 'northamerica', lat: 41.5, lon: -99.5,
    vehicle: 'schoolbus',
  },
  {
    id: 'highlands', name: 'Guardian of the Highlands', region: 'centralamerica', lat: 14.9, lon: -91.3,
    vehicle: 'camioneta',
  },
  { id: 'amazon', name: 'Guardian of the Amazon', region: 'southamerica', lat: -3.4, lon: -61, vehicle: 'riverboat' },
  { id: 'tundra', name: 'Guardian of the Tundra', region: 'polar', lat: 64.8, lon: -147.7, vehicle: 'skiplane' },
];
