"""Rebuilds lib/data/zips.json and lib/data/zip-coordinates.json from the GeoNames US postal code list (CC BY 4.0).

Download and unzip https://download.geonames.org/export/zip/US.zip, then run:
    python3 scripts/build-zips.py path/to/US.txt lib/data

zips.json: the first 3 digits of the ZIP -> "TXHouston:0203|TXBellaire:01", where each
entry is a state, a city, and the last 2 digits of every ZIP code in that city.

zip-coordinates.json: the first 3 digits -> 11 characters per ZIP code, holding its last
2 digits, latitude x 100 (4 digits), and longitude west x 100 (5 digits).
"""
import collections, csv, json, sys

STATES = set(
    "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()
)

coordinates = collections.defaultdict(list)
groups = collections.defaultdict(lambda: collections.defaultdict(list))
with open(sys.argv[1], encoding="utf8") as source:
    for row in csv.reader(source, delimiter="\t", quoting=csv.QUOTE_NONE):
        zip_code, city, state = row[1], row[2], row[4]
        if state not in STATES:
            continue  # Military and overseas addresses
        assert len(zip_code) == 5 and not set(city) & set(":|"), row
        groups[zip_code[:3]][state + city].append(zip_code[3:])
        # A few Pacific islands sit past 180 degrees, so west goes above it.
        north, west = round(float(row[9]) * 100), round(-float(row[10]) * 100) % 36000
        assert 1800 < north < 7200 and 6600 < west < 20000, row
        coordinates[zip_code[:3]].append(f"{zip_code[3:]}{north:04}{west:05}")

data = {prefix: "|".join(f"{place}:{''.join(sorted(ends))}" for place, ends in sorted(places.items())) for prefix, places in sorted(groups.items())}
points = {prefix: "".join(sorted(entries)) for prefix, entries in sorted(coordinates.items())}
for name, content in (("zips", data), ("zip-coordinates", points)):
    with open(f"{sys.argv[2]}/{name}.json", "w", encoding="utf8") as out:
        json.dump(content, out, ensure_ascii=False, separators=(",", ":"))
print(sum(len(v) for p in groups.values() for v in p.values()), "ZIP codes")
