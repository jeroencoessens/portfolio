/** Where you can begin, and where you can fly to. */

/** Stops on the globe, and places to begin with a lot of red land around them. */
const city = (name, lat, lon) => ({ name, lat, lon, start: true });

/** Little red land here: only a stop. */
const stop = (name, lat, lon) => ({ name, lat, lon, start: false });

export const CITIES = {
  europe: [
    city('Vienna', 48.21, 16.37), city('Warsaw', 52.23, 21.01), city('Bern', 46.95, 7.45),
    city('Copenhagen', 55.68, 12.57), city('Helsinki', 60.17, 24.94), stop('Dublin', 53.35, -6.26),
    city('Lisbon', 38.72, -9.14), city('Madrid', 40.42, -3.7), city('Sofia', 42.7, 23.32),
    city('Kyiv', 50.45, 30.52), city('Bursa', 40.19, 29.06), city('Kazan', 55.79, 49.12),
  ],
  africa: [
    city('Kigali', -1.94, 30.06), city('Accra', 5.6, -0.19), city('Dakar', 14.72, -17.47),
    city('Lusaka', -15.39, 28.32), city('Windhoek', -22.56, 17.07), stop('Antananarivo', -18.88, 47.51),
  ],
  mena: [
    city('Khartoum', 15.5, 32.56), stop('Sanaa', 15.37, 44.19), stop('Amman', 31.95, 35.93),
    city('Erbil', 36.19, 44.01), city('Tabriz', 38.08, 46.29),
  ],
  siberia: [
    city('Astana', 51.17, 71.43), city('Bishkek', 42.87, 74.59), city('Ulan-Ude', 51.83, 107.58),
    city('Yakutsk', 62.03, 129.73),
  ],
  eastasia: [
    city('Ulaanbaatar', 47.89, 106.91), city('Chengdu', 30.57, 104.07), city('Harbin', 45.8, 126.53),
    city('Kunming', 25.04, 102.72), stop('Daejeon', 36.35, 127.38), stop('Sendai', 38.27, 140.87),
  ],
  southasia: [
    city('Kathmandu', 27.71, 85.32), city('Dhaka', 23.81, 90.41), city('Islamabad', 33.68, 73.05),
    city('Jaipur', 26.91, 75.79), stop('Colombo', 6.93, 79.86),
  ],
  seasia: [
    city('Phnom Penh', 11.56, 104.93), city('Da Lat', 11.94, 108.44), city('Samarinda', -0.5, 117.15),
    city('Bandar Seri Begawan', 4.9, 114.94), stop('Kuala Lumpur', 3.14, 101.69), stop('Cebu', 10.32, 123.9),
  ],
  oceania: [
    city('Canberra', -35.28, 149.13), city('Adelaide', -34.93, 138.6), city('Perth', -31.95, 115.86),
    city('Darwin', -12.46, 130.84), stop('Port Moresby', -9.44, 147.18), stop('Wellington', -41.29, 174.78),
  ],
  northamerica: [
    city('Ottawa', 45.42, -75.7), city('Edmonton', 53.55, -113.49), city('Denver', 39.74, -104.99),
    city('Sacramento', 38.58, -121.49), city('Austin', 30.27, -97.74), city('Nashville', 36.16, -86.78),
  ],
  centralamerica: [
    city('Guadalajara', 20.66, -103.35), city('Zacatecas', 22.77, -102.58), city('Puebla', 19.04, -98.21),
    city('Panama City', 8.98, -79.52), stop('Guatemala City', 14.63, -90.51), stop('Managua', 12.11, -86.24),
    stop('San José', 9.93, -84.08), stop('Santo Domingo', 18.49, -69.93),
  ],
  southamerica: [
    city('Montevideo', -34.9, -56.16), city('Asunción', -25.26, -57.58), city('La Paz', -16.49, -68.12),
    city('Brasília', -15.79, -47.88), city('Paramaribo', 5.87, -55.17),
  ],
  polar: [
    city('Tromsø', 69.65, 18.96), city('Murmansk', 68.97, 33.08), city('Fairbanks', 64.84, -147.72),
    stop('Iqaluit', 63.75, -68.52), stop('Reykjavík', 64.15, -21.94), stop('Nuuk', 64.18, -51.72),
  ],
};

/** Where a game starts when nobody chooses: Vienna. */
export const [START] = CITIES.europe;

export const PLANET_SIZES = [
  { divisions: 50, name: 'Small' },
  { divisions: 75, name: 'Medium' },
  { divisions: 90, name: 'Standard' },
  { divisions: 120, name: 'Large' },
];
