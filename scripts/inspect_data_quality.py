
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
df = pd.read_csv(ROOT / "data" / "exoplanets_raw.csv")

# Compare system multiplicity
print("=== SYSTEM MULTIPLICITY DISCREPANCIES ===")

group_sizes = df.groupby("hostname").size()
grouped_counts = group_sizes.value_counts().sort_index()

catalogue_counts = df["sy_pnum"].value_counts().sort_index()

print("\nNumber of systems by actual row count:")
print(grouped_counts.to_string())

print("\nNumber of planets by catalogue sy_pnum:")
print(catalogue_counts.to_string())

print("\nRows where sy_pnum differs from actual hostname group size:")

actual_size = df["hostname"].map(group_sizes)
mismatch = df[df["sy_pnum"] != actual_size]

print(f"Number of affected planets: {len(mismatch)}")
print(
    mismatch[
        ["pl_name", "hostname", "sy_pnum"]
    ].to_string(index=False)
)

# Inspect extreme density observations
print("\n=== EXTREME DENSITY OBSERVATIONS ===")

density_columns = [
    "pl_name", "hostname", "pl_dens",
    "pl_bmasse", "pl_rade",
    "pl_bmassprov", "discoverymethod",
    "disc_year"
]

print(
    df.nlargest(15, "pl_dens")[density_columns]
    .to_string(index=False)
)

# Check physical values that cannot be positive
print("\n=== NON-POSITIVE MEASUREMENTS ===")

for col in ["pl_rade", "pl_bmasse", "pl_dens",
            "pl_orbper", "pl_orbsmax", "pl_eqt"]:
    count = (df[col].notna() & (df[col] <= 0)).sum()
    print(f"{col}: {count}")
