"""Rebuilds lib/data/time-zones.json from GeoNames (CC BY 4.0).

Download and unzip https://download.geonames.org/export/zip/US.zip and
https://download.geonames.org/export/dump/cities500.zip, then run:
python3 scripts/build-time-zones.py US.txt cities500.txt lib/data

states: the zone of each state whose towns all share one.
zips:   for the other states, the first 3 digits of a ZIP code -> one zone, or zone -> last 2 digits.
        A ZIP code is left out when towns near it disagree, so nobody is shown a wrong time.
"""
import collections, csv, json, math, sys

# Zones that keep the same clock today share one letter.
ZONES = {
    "E": "New_York Detroit Kentucky/Louisville Kentucky/Monticello Indiana/Indianapolis Indiana/Vincennes Indiana/Marengo Indiana/Petersburg Indiana/Vevay Indiana/Winamac",
    "C": "Chicago Menominee Indiana/Tell_City Indiana/Knox North_Dakota/Beulah North_Dakota/Center North_Dakota/New_Salem",
    "M": "Denver Boise",
    "P": "Los_Angeles",
    "A": "Phoenix",
    "K": "Anchorage Juneau Sitka Metlakatla Yakutat Nome",
    "H": "Honolulu",
}
letter = {name: key for key, names in ZONES.items() for name in names.split()}
NEAR, FAR = 15, 60  # Miles


def rows(path):
    with open(path, encoding="utf8") as source:
        yield from csv.reader(source, delimiter="\t", quoting=csv.QUOTE_NONE)


def miles(a, b):
    return math.hypot((a[0] - b[0]) * 69, (a[1] - b[1]) * 69 * math.cos(math.radians(a[0])))


towns = collections.defaultdict(list)
for r in rows(sys.argv[2]):
    if r[8] == "US" and r[6] == "P":
        towns[r[10]].append((float(r[4]), float(r[5]), letter[r[17].split("/", 1)[1]]))

states = {s: t[0][2] for s, t in sorted(towns.items()) if len({x[2] for x in t}) == 1}
# Its western islands keep Hawaii's clock, but no town there is big enough to be listed.
states.pop("AK")

zips = collections.defaultdict(lambda: collections.defaultdict(set))
for r in rows(sys.argv[1]):
    code, state = r[1], r[4]
    if state in states or state not in towns:
        continue
    here = (float(r[9]), float(r[10]))
    close = sorted((miles(here, t), t[2]) for t in towns[state])
    zones = {z for d, z in close if d <= NEAR} or {z for d, z in close[:3] if d <= FAR}
    zips[code[:3]][zones.pop() if len(zones) == 1 else "?"].add(code[3:])

out = {p: next(iter(z)) if len(z) == 1 else {k: "".join(sorted(v)) for k, v in sorted(z.items()) if k != "?"} for p, z in sorted(zips.items()) if set(z) != {"?"}}
with open(f"{sys.argv[3]}/time-zones.json", "w", encoding="utf8") as f:
    json.dump({"states": states, "zips": out}, f, separators=(",", ":"))
unsure = sum(len(z["?"]) for z in zips.values() if "?" in z)
print(len(states), "single-zone states;", unsure, "of", sum(len(v) for z in zips.values() for v in z.values()), "other ZIP codes left out")
