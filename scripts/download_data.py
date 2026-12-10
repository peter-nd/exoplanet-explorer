
from pathlib import Path
from io import StringIO

import pandas as pd
import requests


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(exist_ok=True)

URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"

columns = [
    "pl_name", "hostname",
    "pl_rade", "pl_radeerr1", "pl_radeerr2",
    "pl_rade_reflink",
    "pl_bmasse", "pl_bmasseerr1", "pl_bmasseerr2",
    "pl_bmasse_reflink", "pl_bmassprov", "pl_dens",
    "pl_orbper", "pl_orbpererr1", "pl_orbpererr2",
    "pl_orbsmax", "pl_orbeccen", "pl_orbincl", "pl_eqt",
    "discoverymethod", "disc_year", "disc_facility",
    "sy_pnum", "sy_snum", "sy_dist",
    "st_teff", "st_rad", "st_mass", "st_lum",
    "ra", "dec",
    "pl_controv_flag",
]

query = f"""
SELECT {", ".join(columns)}
FROM pscomppars
"""

print("Downloading data from NASA Exoplanet Archive...")

response = requests.get(
    URL,
    params={"query": query, "format": "csv"},
    timeout=120,
)
response.raise_for_status()

df = pd.read_csv(StringIO(response.text))

output_path = DATA_DIR / "exoplanets_raw.csv"
df.to_csv(output_path, index=False)

print("\nDownload successful!")
print(f"Rows: {len(df):,}")
print(f"Columns: {len(df.columns)}")
print(f"Saved to: {output_path}")

print("\nFirst five rows:")
print(df.head().to_string())

print("\nMissing values (%):")
print((df.isna().mean() * 100).round(1).to_string())

print("\nData types:")
print(df.dtypes.to_string())
