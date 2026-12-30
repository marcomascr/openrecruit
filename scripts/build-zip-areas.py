"""Rebuilds public/zip-areas, the ZIP code borders on the admin map, from U.S. Census Bureau data (public domain).

Download and unzip https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_zcta520_500k.zip, then run:
npx mapshaper cb_2020_us_zcta520_500k.shp -simplify dp interval=60 keep-shapes -clean -filter-fields ZCTA5CE20 -o areas.json format=geojson precision=0.0001
uv run --with shapely python scripts/build-zip-areas.py areas.json public/zip-areas

index.json: the first 3 digits -> west, south, east, north.
770.json:   ZIP code -> [longitude, latitude of a point well inside it, polygons]. Each ring is x, y, then steps from
            the point before. Everything is in ten-thousandths of a degree.
"""
import collections, json, os, sys
from shapely.geometry import shape
from shapely.ops import polylabel

units = lambda value: round(value * 10_000)


def ring(points):
    out, last = [], (0, 0)
    for point in points:
        here = (units(point[0]), units(point[1]))
        if here != last or not out:
            out += [here[0] - last[0], here[1] - last[1]]
        last = here
    return out


groups = collections.defaultdict(dict)
for feature in json.load(open(sys.argv[1]))["features"]:
    if not feature["geometry"]:
        continue
    zip_code = feature["properties"]["ZCTA5CE20"]
    area = shape(feature["geometry"])
    parts = sorted(getattr(area, "geoms", [area]), key=lambda p: -p.area)
    middle = polylabel(parts[0].buffer(0) if parts[0].is_valid else parts[0].convex_hull, 0.002) if parts[0].area > 1e-5 else parts[0].representative_point()
    groups[zip_code[:3]][zip_code] = [units(middle.x), units(middle.y), [[ring(r.coords) for r in (p.exterior, *p.interiors)] for p in parts]]

os.makedirs(sys.argv[2], exist_ok=True)
index = {}
for prefix, areas in sorted(groups.items()):
    xs, ys = [], []
    for _, _, polygons in areas.values():
        for polygon in polygons:
            x = y = 0
            for dx, dy in zip(polygon[0][::2], polygon[0][1::2]):
                x, y = x + dx, y + dy
                if x < 0:  # A few Alaskan islands sit past 180 degrees.
                    xs.append(x), ys.append(y)
    if xs:
        index[prefix] = [round(v / 10_000, 2) for v in (min(xs), min(ys), max(xs), max(ys))]
    with open(f"{sys.argv[2]}/{prefix}.json", "w") as out:
        json.dump(areas, out, separators=(",", ":"))
with open(f"{sys.argv[2]}/index.json", "w") as out:
    json.dump(index, out, separators=(",", ":"))
print(sum(map(len, groups.values())), "ZIP codes in", len(index), "files")
