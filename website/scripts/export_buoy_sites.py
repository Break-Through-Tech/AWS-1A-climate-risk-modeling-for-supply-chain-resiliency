"""Export where and when each buoy reported, for the Buoy map page.

The website has no backend, so this runs once and saves a small JSON file:
public/buoys/sites.json.

Which buoys: the 62 sites the model uses (data/processed/features-*.csv), so the
count matches the rest of the site.
When they reported: the daily TAO readings (data/processed/tao-all2-*.csv). The
model's monthly table drops some months, such as before a buoy has a baseline, so
it would make buoys look like they arrived later than they did.
Where: each site's planned mooring position (nominal_lat / nominal_lon). The real
readings drift up to about 2° of latitude and 7° of longitude.

Needs the processed data, which is not in git. Run from website/:

    python3 scripts/export_buoy_sites.py
"""

import json
import pathlib

import pandas as pd

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = REPO_ROOT / "data" / "processed"
OUTPUT = pathlib.Path(__file__).resolve().parents[1] / "public" / "buoys" / "sites.json"
SPLITS = ["train", "val", "test"]


def main():
    modeled = pd.concat(pd.read_csv(DATA / f"features-{s}.csv", usecols=["site_id"]) for s in SPLITS)
    site_ids = set(modeled["site_id"])

    daily = pd.concat(
        pd.read_csv(DATA / f"tao-all2-{s}.csv", usecols=["site_id", "year", "month", "nominal_lat", "nominal_lon"])
        for s in SPLITS
    )
    daily = daily[daily["site_id"].isin(site_ids)]
    daily["ym"] = daily["year"] * 100 + daily["month"]

    sites = []
    for site_id, rows in daily.groupby("site_id"):
        months = sorted(rows["ym"].unique())
        sites.append(
            {
                "id": site_id,
                "lat": int(rows["nominal_lat"].iloc[0]),
                "lon": int(rows["nominal_lon"].iloc[0]),
                # First month with a reading, as "YYYY-MM".
                "first": f"{months[0] // 100}-{months[0] % 100:02d}",
                # Every year with at least one reading.
                "years": sorted({int(m // 100) for m in months}),
            }
        )

    sites.sort(key=lambda s: (s["first"], s["lon"], s["lat"]))
    years = sorted({y for s in sites for y in s["years"]})

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps({"years": [years[0], years[-1]], "sites": sites}, separators=(",", ":")))
    print(f"Saved {len(sites)} buoys, {years[0]}–{years[-1]}, to {OUTPUT}")


if __name__ == "__main__":
    main()
