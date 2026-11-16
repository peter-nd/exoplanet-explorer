
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
df = pd.read_csv(ROOT / "data" / "exoplanets_raw.csv")

print("\n=== DATASET OVERVIEW ===")
print(f"Total planets: {len(df):,}")
print(f"Unique host stars: {df['hostname'].nunique():,}")

print("\n=== MASS PROVENANCE ===")
print(df["pl_bmassprov"].value_counts(dropna=False).to_string())

print("\n=== DISCOVERY METHODS ===")
print(df["discoverymethod"].value_counts().to_string())

print("\n=== PLANETARY SYSTEMS ===")
print(f"Single-planet systems: {(df['sy_pnum'] == 1).sum():,}")
print(f"Multi-planet systems: {(df['sy_pnum'] > 1).sum():,}")
print("\nPlanets per system:")
print(df.groupby("hostname").size().value_counts().sort_index().to_string())

print("\n=== MEASUREMENT AVAILABILITY ===")
for col in ["pl_rade", "pl_bmasse", "pl_dens",
            "pl_orbper", "pl_orbsmax", "pl_eqt"]:
    print(f"{col:15} {df[col].notna().sum():5,} available")

print("\n=== MASS AND RADIUS COMBINATIONS ===")
print(f"Both available: {df[['pl_bmasse', 'pl_rade']].notna().all(axis=1).sum():,}")
print(f"Mass only: {(
    df['pl_bmasse'].notna() & df['pl_rade'].isna()
).sum():,}")
print(f"Radius only: {(
    df['pl_bmasse'].isna() & df['pl_rade'].notna()
).sum():,}")

print("\n=== DISCOVERY YEARS ===")
print(df["disc_year"].describe().to_string())

print("\n=== DUPLICATE PLANET NAMES ===")
print(f"Duplicates: {df['pl_name'].duplicated().sum()}")

print("\n=== NUMERICAL RANGES ===")
for col in ["pl_rade", "pl_bmasse", "pl_dens",
            "pl_orbper", "pl_orbsmax", "pl_eqt"]:
    print(f"\n{col}")
    print(df[col].describe().to_string())
