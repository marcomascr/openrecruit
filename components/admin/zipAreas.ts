type Point = [number, number];
type Box = [west: number, south: number, east: number, north: number];
export type Area = { middle: Point; polygons: Point[][][] };

/** Every area fetched so far, kept while the tab is open. The files come from scripts/build-zip-areas.py. */
export const loadedAreas = new Map<string, Area>();
const files = new Map<string, Promise<unknown>>();

async function fetchJson<T>(name: string) {
  const response = await fetch(`/zip-areas/${name}.json`);
  if (!response.ok) throw new Error(`Status ${response.status} for ${name}`);
  return (await response.json()) as T;
}

/** Fetches a file once. One that fails can be tried again. */
function once<T>(name: string, use: (data: T) => unknown = (data) => data) {
  let file = files.get(name);
  if (!file) {
    file = fetchJson<T>(name).then(use);
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}

const index = () => once<Record<string, Box>>("index") as Promise<Record<string, Box>>;

function ring(steps: number[]) {
  const points: Point[] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i < steps.length; i += 2) {
    x += steps[i];
    y += steps[i + 1];
    points.push([x / 10_000, y / 10_000]);
  }
  return points;
}

const load = (prefix: string) =>
  once<Record<string, [number, number, number[][][]]>>(prefix, (areas) => {
    for (const [zip, [x, y, polygons]] of Object.entries(areas)) loadedAreas.set(zip, { middle: [x / 10_000, y / 10_000], polygons: polygons.map((p) => p.map(ring)) });
  });

/** Loads the areas touching this box. True when there is something new to draw. */
export async function areasIn([west, south, east, north]: Box) {
  const before = loadedAreas.size;
  const wanted = Object.entries(await index()).filter(([, b]) => b[0] <= east && b[2] >= west && b[1] <= north && b[3] >= south);
  await Promise.all(wanted.map(([prefix]) => load(prefix)));
  return loadedAreas.size > before;
}
