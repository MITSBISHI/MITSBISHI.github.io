"""Rebuilds assets/js/places.js and config/country_names.json. The clock itself never runs this.

Usage: python3 tools/build_places.py ne_10m_populated_places_simple.geojson

Cities come from Natural Earth (public domain):
https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
Time zones and country names come from the tz database installed on this computer (public domain).
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

CITIES_PER_COUNTRY = 40  # Plus every capital and regional capital.
ALL_CITIES = {"GB", "IN"}
ZONEINFO = Path("/usr/share/zoneinfo")

# Natural Earth has no code for these, or one that UK government usage does not follow.
CODES = {"Kosovo": "XK", "Northern Cyprus": "CY", "Somaliland": "SO"}
CRIMEA = {"Simferopol", "Sevastopol", "Kerch", "Yevpatoriya", "Yalta", "Feodosiya", "Dzhankoy"}

# One zone covers all of India, but its listed city is at the far east. Use the middle instead.
ZONE_OVERRIDES = {"Asia/Kolkata": (21.1, 79.1)}
NAME_OVERRIDES = {"GB": "United Kingdom", "XK": "Kosovo"}


def short(n):
    return f"{n:.1f}".removesuffix(".0")


def countries(path):
    found = defaultdict(list)
    for feature in json.loads(Path(path).read_text(encoding="utf-8"))["features"]:
        p = feature["properties"]
        code = CODES.get(p["adm0name"], p["iso_a2"])
        if p["name"] in CRIMEA and code == "RU":
            code = "UA"
        if code != "AQ":
            found[code].append(p)

    result = {}
    for code, cities in sorted(found.items()):
        cities.sort(key=lambda p: -p["pop_max"])
        chosen = {}
        for i, p in enumerate(cities):
            if not (code in ALL_CITIES or i < CITIES_PER_COUNTRY or "capital" in p["featurecla"].lower()):
                continue
            name = p["name"].strip()
            place = (p["latitude"], p["longitude"])
            if name in chosen:
                other = chosen[name]
                if abs(other[0] - place[0]) + abs(other[1] - place[1]) < 0.5:
                    continue  # The same city listed twice.
                name = f'{name} ({p["adm1name"]})'
            chosen[name] = place
        result[code] = "|".join(f"{n};{short(a)};{short(b)}" for n, (a, b) in chosen.items())
    return result


def degrees(text):
    """Converts +DDMM, +DDMMSS, +DDDMM or +DDDMMSS."""
    sign, digits = (-1 if text[0] == "-" else 1), text[1:]
    whole = len(digits) - (2 if len(digits) <= 5 else 4)
    return sign * (int(digits[:whole]) + int(digits[whole:whole + 2]) / 60)


def zones():
    found = {}
    for line in (ZONEINFO / "zone.tab").read_text().splitlines():
        if line.startswith("#"):
            continue
        _, where, name = line.split("\t")[:3]
        split = max(where.rfind("+"), where.rfind("-"))
        found[name] = (degrees(where[:split]), degrees(where[split:]))
    found.update(ZONE_OVERRIDES)

    # Browsers may report an older name, such as Asia/Calcutta.
    links = [line.split()[1:3] for line in (ZONEINFO / "tzdata.zi").read_text().splitlines() if line.startswith("L ")]
    for target, name in links:
        if name not in found and target in found and "/" in name:
            found[name] = found[target]
    return {name: [round(a, 1), round(b, 1)] for name, (a, b) in sorted(found.items())}


def country_names(codes):
    """English names, for browsers that have none of their own."""
    found = dict(
        line.split("\t")[:2]
        for line in (ZONEINFO / "iso3166.tab").read_text(encoding="utf-8").splitlines()
        if not line.startswith("#")
    )
    found.update(NAME_OVERRIDES)
    return {code: found[code] for code in codes}


def lines(data):
    return "{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in data.items()) + "\n}"


root = Path(__file__).parent.parent
places = countries(sys.argv[1])
(root / "config/country_names.json").write_text(lines(country_names(places)) + "\n", encoding="utf-8")

out = root / "assets/js/places.js"
out.write_text(
    "// Made by tools/build_places.py. Do not edit by hand.\n"
    "// Cities: Natural Earth. Time zones: tz database. Both are public domain.\n\n"
    '// Country code: "name;latitude;longitude|...", largest city first.\n'
    f"export const COUNTRIES = {lines(places)};\n\n"
    "// Time zone: a point inside it.\n"
    f"export const ZONES = {lines(zones())};\n",
    encoding="utf-8",
)
