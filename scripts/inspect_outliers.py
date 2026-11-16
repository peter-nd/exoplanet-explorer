
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
df = pd.read_csv(ROOT / "data" / "exoplanets_raw.csv")

columns = {
    "pl_bmasse": "Largest planetary masses",
    "pl_rade": "Largest planetary radii",
    "pl_dens": "Highest planetary densities",
    "pl_orbper": "Longest orbital periods",
    "pl_orbsmax": "Largest semi-major axes",
    "pl_eqt": "Highest equilibrium temperatures",
}

for column, title in columns.items():
    print(f"\n{'=' * 65}")
    print(title)
    print("=" * 65)

    result = df.nlargest(10, column)[
        ["pl_name", "hostname", column,
         "discoverymethod", "pl_bmassprov",
         "disc_year"]
    ]

    print(result.to_string(index=False))

print("\n=== SYSTEM COUNT CONSISTENCY ===")

actual_systems = df.groupby("hostname").size()
print(f"Unique systems: {len(actual_systems):,}")
print(f"Single-planet systems: {(actual_systems == 1).sum():,}")
print(f"Multi-planet systems: {(actual_systems > 1).sum():,}")
print(f"Planets in multi-planet systems: "
      f"{actual_systems[actual_systems > 1].sum():,}")

print("\nCatalogue system multiplicity (sy_pnum):")
print(df["sy_pnum"].value_counts().sort_index().to_string())
