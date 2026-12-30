import points from "./data/zip-coordinates.json";

const WIDTH = 11; // Characters per ZIP code. See scripts/build-zips.py.
const EARTH_MILES = 3958.8;
const radians = (hundredths: string) => (Number(hundredths) / 100) * (Math.PI / 180);

const find = (zip: string) => (points as Record<string, string>)[zip.slice(0, 3)]?.match(/.{11}/g)?.find((entry) => entry.startsWith(zip.slice(3)));

/** The middle of a ZIP code, for the map. */
export function zipPoint(zip: string) {
  const entry = find(zip);
  if (!entry) return null;
  const west = Number(entry.slice(6)) / 100;
  return { lat: Number(entry.slice(2, 6)) / 100, lon: west > 180 ? 360 - west : -west };
}

/**
 * Miles to every ZIP code within `miles` of `zip`, nearest first. Null if `zip` isn't in the list.
 * Distances are straight lines between the middles of the two ZIP codes, so driving takes longer.
 */
export function zipsWithin(zip: string, miles: number): Map<string, number> | null {
  const all = points as Record<string, string>;
  const home = find(zip);
  if (!home) return null;
  const [north, west] = [radians(home.slice(2, 6)), radians(home.slice(6))];

  const found: [string, number][] = [];
  for (const [prefix, entries] of Object.entries(all)) {
    for (let i = 0; i < entries.length; i += WIDTH) {
      const n = radians(entries.slice(i + 2, i + 6));
      if (Math.abs(n - north) * EARTH_MILES > miles) continue; // Too far north or south already
      const w = radians(entries.slice(i + 6, i + WIDTH));
      const h = Math.sin((n - north) / 2) ** 2 + Math.cos(n) * Math.cos(north) * Math.sin((w - west) / 2) ** 2;
      const distance = 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
      if (distance <= miles) found.push([prefix + entries.slice(i, i + 2), distance]);
    }
  }
  return new Map(found.sort((a, b) => a[1] - b[1]));
}

/** Straight-line miles between two ZIP codes, or null if either isn't in the list. */
export function milesBetween(a: string, b: string): number | null {
  const [from, to] = [find(a), find(b)];
  if (!from || !to) return null;
  const [n1, w1, n2, w2] = [from, to].flatMap((e) => [radians(e.slice(2, 6)), radians(e.slice(6))]);
  const h = Math.sin((n2 - n1) / 2) ** 2 + Math.cos(n1) * Math.cos(n2) * Math.sin((w2 - w1) / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}
