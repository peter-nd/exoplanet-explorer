
import { useEffect, useMemo, useState } from "react";
import Plot from "react-plotly.js";
import "./App.css";

type Planet = {
  pl_name: string;
  hostname: string;
  pl_rade: number | null;
  pl_bmasse: number | null;
  pl_dens: number | null;
  pl_orbper: number | null;
  pl_orbsmax: number | null;
  pl_eqt: number | null;
  pl_bmassprov: string | null;
  discoverymethod: string;
  disc_year: number | null;
  sy_pnum: number | null;
};

function App() {
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("All");
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);

  useEffect(() => {
    fetch("/data/exoplanets.json")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the dataset.");
        return response.json();
      })
      .then((data: Planet[]) => {
        setPlanets(data);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const methods = useMemo(
    () => ["All", ...Array.from(new Set(planets.map(p => p.discoverymethod))).sort()],
    [planets]
  );

  const filteredPlanets = useMemo(
    () => planets.filter(p => method === "All" || p.discoverymethod === method),
    [planets, method]
  );

  const systems = useMemo(
    () => new Set(planets.map(p => p.hostname)).size,
    [planets]
  );

  const chartPlanets = filteredPlanets.filter(
    p => p.pl_rade != null && p.pl_bmasse != null &&
         p.pl_rade > 0 && p.pl_bmasse > 0
  );

  if (loading) return <main className="status">Loading exoplanet catalogue...</main>;
  if (error) return <main className="status error">Error: {error}</main>;

  return (
    <main className="dashboard">
      <header className="topbar">
        <div>
          <div className="eyebrow">NASA EXOPLANET ARCHIVE · DATA EXPLORATION</div>
          <h1>Exoplanet Explorer</h1>
          <p className="subtitle">
            Exploring the properties and diversity of confirmed planets beyond our Solar System.
          </p>
        </div>
        <div className="catalogue-label">
          <span className="status-dot" />
          Catalogue snapshot · November 2026
        </div>
      </header>

      <section className="stats">
        <div className="stat-card">
          <span className="stat-label">CONFIRMED PLANETS</span>
          <strong>{planets.length.toLocaleString()}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">HOST STARS</span>
          <strong>{systems.toLocaleString()}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">VISIBLE IN CHART</span>
          <strong>{chartPlanets.length.toLocaleString()}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">DISCOVERY METHODS</span>
          <strong>{methods.length - 1}</strong>
        </div>
      </section>

      <section className="content-grid">
        <div className="chart-card">
          <div className="card-heading">
            <div>
              <div className="eyebrow">PLANETARY PROPERTIES</div>
              <h2>Mass vs. radius</h2>
              <p>Comparing the measured sizes and masses of confirmed exoplanets.</p>
            </div>
            <label className="filter">
              <span>Discovery method</span>
              <select value={method} onChange={e => setMethod(e.target.value)}>
                {methods.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          </div>

          <Plot
            data={[{
              x: chartPlanets.map(p => p.pl_rade),
              y: chartPlanets.map(p => p.pl_bmasse),
              text: chartPlanets.map(p => p.pl_name),
              customdata: chartPlanets.map(p => [
                p.hostname, p.discoverymethod, p.disc_year, p.pl_bmassprov
              ]),
              type: "scatter",
              mode: "markers",
              marker: {
                size: 7,
                color: "#66b3c9",
                opacity: 0.68,
                line: { width: 0.4, color: "#b8e2eb" }
              },
              hovertemplate:
                "<b>%{text}</b><br>" +
                "Radius: %{x:.2f} Earth radii<br>" +
                "Mass: %{y:.2f} Earth masses<br>" +
                "Host: %{customdata[0]}<br>" +
                "Method: %{customdata[1]}<br>" +
                "Year: %{customdata[2]}<extra></extra>"
            }]}
            layout={{
              autosize: true,
              paper_bgcolor: "rgba(0,0,0,0)",
              plot_bgcolor: "rgba(0,0,0,0)",
              font: { color: "#b8c5d1", family: "Inter, sans-serif" },
              margin: { l: 70, r: 25, t: 20, b: 65 },
              xaxis: {
                title: "Planet radius (Earth radii)",
                type: "log",
                gridcolor: "#263746",
                zeroline: false
              },
              yaxis: {
                title: "Planet mass (Earth masses)",
                type: "log",
                gridcolor: "#263746",
                zeroline: false
              },
              hoverlabel: {
                bgcolor: "#172635",
                bordercolor: "#496579",
                font: { color: "#ffffff" }
              },
              showlegend: false
            }}
            config={{ responsive: true, displaylogo: false }}
            useResizeHandler
            style={{ width: "100%", height: "520px" }}
            onClick={(event) => {
              const point = event.points[0];
              const name = String(point.text);
              const planet = chartPlanets.find(p => p.pl_name === name);
              if (planet) setSelectedPlanet(planet);
            }}
          />

          <div className="chart-footer">
            Showing {chartPlanets.length.toLocaleString()} planets with both mass and radius measurements.
            Select a point to inspect a planet.
          </div>
        </div>

        <aside className="detail-card">
          <div className="eyebrow">PLANET DETAILS</div>
          {selectedPlanet ? (
            <>
              <h2>{selectedPlanet.pl_name}</h2>
              <p className="host-name">Host star: {selectedPlanet.hostname}</p>
              <div className="detail-divider" />
              <Detail label="Radius" value={selectedPlanet.pl_rade} unit="Earth radii" />
              <Detail label="Mass" value={selectedPlanet.pl_bmasse} unit="Earth masses" />
              <Detail label="Catalogue density" value={selectedPlanet.pl_dens} unit="g/cm³" />
              <Detail label="Orbital period" value={selectedPlanet.pl_orbper} unit="days" />
              <Detail label="Semi-major axis" value={selectedPlanet.pl_orbsmax} unit="AU" />
              <Detail label="Equilibrium temperature" value={selectedPlanet.pl_eqt} unit="K" />
              <div className="detail-divider" />
              <Detail label="Discovery method" value={selectedPlanet.discoverymethod} />
              <Detail label="Discovery year" value={selectedPlanet.disc_year} />
              <Detail label="Mass provenance" value={selectedPlanet.pl_bmassprov} />
              <Detail label="Planets reported in system" value={selectedPlanet.sy_pnum} />
            </>
          ) : (
            <div className="empty-detail">
              <div className="planet-symbol">◉</div>
              <p>Select a planet in the scatterplot to explore its properties.</p>
            </div>
          )}
        </aside>
      </section>

      <footer>
        Data source: NASA Exoplanet Archive · Planetary Systems Composite Parameters
      </footer>
    </main>
  );
}

function Detail({
  label,
  value,
  unit = ""
}: {
  label: string;
  value: string | number | null;
  unit?: string;
}) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>
        {value == null ? "Not available" :
          typeof value === "number" ? value.toLocaleString(undefined, { maximumFractionDigits: 3 }) : value}
        {value != null && unit ? ` ${unit}` : ""}
      </strong>
    </div>
  );
}

export default App;
