# Exoplanet Explorer

Exoplanet Explorer is an interactive React and TypeScript dashboard for exploring confirmed exoplanets using data from the NASA Exoplanet Archive.

## Features

- Filter planets by discovery method, size, temperature, habitable zone, and other properties
- Compare mass and radius, orbital periods, and planetary system architectures
- Explore discovery trends, radius distributions, and nearby systems in 3D
- Inspect individual planets and host systems through interactive charts

## Run locally

```bash
cd frontend
npm install
npm run dev
```

The app loads its local dataset from `frontend/public/data/exoplanets.json`.

## Data

The catalogue uses NASA Exoplanet Archive Planetary Systems Composite Parameters. The figures illustrate observed exoplanet data, which is affected by detection and survey biases rather than representing the complete population of planets in the galaxy.
