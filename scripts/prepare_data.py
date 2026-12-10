
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"

df = pd.read_csv(DATA_DIR / "exoplanets_raw.csv")


def classify_parameter_reference(reference):
    if pd.isna(reference) or not str(reference).strip():
        return "Reference unavailable"
    if "refstr=calculated_value" in str(reference).lower():
        return "Calculated Value"
    return "Literature reference"


df["pl_rade_source"] = df["pl_rade_reflink"].map(
    classify_parameter_reference
)
df["pl_bmasse_source"] = df["pl_bmasse_reflink"].map(
    classify_parameter_reference
)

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

# Estimate stellar luminosity when NASA does not provide a catalogue value.
# L / L_sun = (R / R_sun)^2 * (Teff / 5772)^4
df["st_lum_calculated"] = (
    df["st_rad"] ** 2
    * (df["st_teff"] / 5772) ** 4
)

# NASA pscomppars reports st_lum as log10(Solar luminosity).
df["st_lum_solar"] = 10 ** df["st_lum"]
luminosity = df["st_lum_solar"].fillna(df["st_lum_calculated"])


def kopparapu_seff(teff, coefficients):
    """Calculate the incident stellar flux boundary used by Kopparapu et al."""
    offset = teff - 5780
    seff_sun, a, b, c = coefficients
    return seff_sun + (a * offset) + (b * offset ** 2) + (c * offset ** 3)


# Coefficients for optimistic and conservative habitable-zone boundaries.
# These are orbital screening limits, not predictions of habitability.
conservative_inner = kopparapu_seff(
    df["st_teff"],
    (1.0146, 8.1884e-5, 1.9394e-9, -4.3614e-12)
)
conservative_outer = kopparapu_seff(
    df["st_teff"],
    (0.3507, 5.9578e-5, -1.6709e-9, -3.0058e-12)
)
optimistic_inner = kopparapu_seff(
    df["st_teff"],
    (1.7763, 1.4335e-4, 3.3954e-9, -7.6364e-12)
)
optimistic_outer = kopparapu_seff(
    df["st_teff"],
    (0.3207, 5.4471e-5, -1.5275e-9, -2.1709e-12)
)

df["hz_conservative_inner_au"] = (
    luminosity / conservative_inner
) ** 0.5
df["hz_conservative_outer_au"] = (
    luminosity / conservative_outer
) ** 0.5
df["hz_optimistic_inner_au"] = (
    luminosity / optimistic_inner
) ** 0.5
df["hz_optimistic_outer_au"] = (
    luminosity / optimistic_outer
) ** 0.5


def classify_hz(row):
    semi_major_axis = row["pl_orbsmax"]
    optimistic_inner = row["hz_optimistic_inner_au"]
    optimistic_outer = row["hz_optimistic_outer_au"]
    conservative_inner = row["hz_conservative_inner_au"]
    conservative_outer = row["hz_conservative_outer_au"]

    if pd.isna(semi_major_axis) or pd.isna(optimistic_inner) or pd.isna(optimistic_outer):
        return "Unknown"

    if (
        conservative_inner <= semi_major_axis <= conservative_outer
    ):
        return "Conservative"

    if (
        optimistic_inner <= semi_major_axis <= optimistic_outer
    ):
        return "Optimistic"

    return "Outside"


df["hz_status"] = df.apply(classify_hz, axis=1)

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
df.drop(
    columns=["pl_rade_reflink", "pl_bmasse_reflink"]
).to_json(json_path, orient="records", indent=2)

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
