
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"

df = pd.read_csv(DATA_DIR / "exoplanets_raw.csv")

# Calculate density from mass and radius.
# Earth's mean density is approximately 5.514 g/cm³.
df["density_calculated"] = (
    5.514 * df["pl_bmasse"] / (df["pl_rade"] ** 3)
)

# Compare calculated density with NASA's reported density.
df["density_ratio"] = (
    df["density_calculated"] / df["pl_dens"]
)

# Convenience variables for frontend filtering.
df["has_mass"] = df["pl_bmasse"].notna()
df["has_radius"] = df["pl_rade"].notna()

df["has_orbit"] = (
    df["pl_orbper"].notna()
    & df["pl_orbsmax"].notna()
)

df["is_multiplanet"] = df["sy_pnum"] > 1

# Flag large discrepancies for investigation.
# These are flags, not automatic exclusions.
df["density_discrepancy"] = (
    df["density_ratio"].notna()
    & (
        (df["density_ratio"] > 2)
        | (df["density_ratio"] < 0.5)
    )
)

# Save processed CSV.
output_path = DATA_DIR / "exoplanets_processed.csv"
df.to_csv(output_path, index=False)

# Export JSON for the React frontend.
frontend_data_dir = ROOT / "frontend" / "public" / "data"
frontend_data_dir.mkdir(parents=True, exist_ok=True)

json_path = frontend_data_dir / "exoplanets.json"
df.to_json(json_path, orient="records", indent=2)

print(f"\nFrontend JSON saved to: {json_path}")

print("Preprocessing complete!")
print(f"Rows: {len(df):,}")
print(f"Columns: {len(df.columns)}")
print(f"Saved to: {output_path}")

print("\n=== DERIVED DENSITY ===")
print(df["density_calculated"].describe().round(2))

print("\n=== DENSITY DISCREPANCIES ===")
print(
    df["density_discrepancy"].value_counts(dropna=False)
)

print("\nLargest density discrepancies:")
print(
    df.loc[
        df["density_ratio"].notna()
    ].assign(
        discrepancy_factor=lambda x: x["density_ratio"].apply(
            lambda v: max(v, 1 / v) if v > 0 else float("inf")
        )
    ).nlargest(10, "discrepancy_factor")[
        ["pl_name", "pl_bmasse", "pl_rade",
         "pl_dens", "density_calculated",
         "density_ratio"]
    ].to_string(index=False)
)
