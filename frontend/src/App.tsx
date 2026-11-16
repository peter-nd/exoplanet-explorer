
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

function PlanetDetails({ planet }: { planet: Planet | null }) {
  return (
    <aside className="detail-card">
      <div className="eyebrow">PLANET DETAILS</div>

      {planet ? (
        <>
          <h2>{planet.pl_name}</h2>
          <p className="detail-host">{planet.hostname}</p>

          <div className="detail-list">
            <Detail label="Radius" value={planet.pl_rade} unit="Earth radii" />
            <Detail label="Mass" value={planet.pl_bmasse} unit="Earth masses" />
            <Detail label="Density" value={planet.pl_dens} unit="g/cm³" />
            <Detail label="Orbital period" value={planet.pl_orbper} unit="days" />
            <Detail label="Semi-major axis" value={planet.pl_orbsmax} unit="AU" />
            <Detail label="Equilibrium temperature" value={planet.pl_eqt} unit="K" />
            <Detail label="Discovery method" value={planet.discoverymethod} />
            <Detail label="Discovery year" value={planet.disc_year} />
            <Detail label="Mass provenance" value={planet.pl_bmassprov} />
            <Detail label="Planets in system" value={planet.sy_pnum} />
          </div>
        </>
      ) : (
        <div className="empty-detail">
          <p>Select a planet in the chart to see its details.</p>
        </div>
      )}
    </aside>
  );
}

function App() {
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("All");
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  const [selectedHost, setSelectedHost] = useState("");
  const [activeChart, setActiveChart] = useState<"mass" | "orbital" | "system">("mass");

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

  const systemHosts = useMemo(() => {
    const counts: Record<string, number> = {};

    planets.forEach(p => {
      counts[p.hostname] = (counts[p.hostname] || 0) + 1;
    });

    return Object.entries(counts)
      .filter(([, count]) => count >= 2)
      .map(([hostname, count]) => ({ hostname, count }))
      .sort((a, b) => b.count - a.count);
  }, [planets]);

  useEffect(() => {
    if (
      systemHosts.length > 0 &&
      !systemHosts.some(s => s.hostname === selectedHost)
    ) {
      setSelectedHost(systemHosts[0].hostname);
    }
  }, [systemHosts, selectedHost]);

  const selectedSystemPlanets = useMemo(() => {
    return filteredPlanets
      .filter(p =>
        p.hostname === selectedHost &&
        p.pl_orbsmax != null &&
        p.pl_orbsmax > 0
      )
      .sort((a, b) => a.pl_orbsmax! - b.pl_orbsmax!);
  }, [filteredPlanets, selectedHost]);

  const chartPlanets = filteredPlanets.filter(
    p =>
      p.pl_rade != null &&
      p.pl_bmasse != null &&
      p.pl_rade > 0 &&
      p.pl_bmasse > 0
  );

  const orbitalPlanets = filteredPlanets.filter(
    p =>
      p.pl_orbsmax != null &&
      p.pl_orbper != null &&
      p.pl_orbsmax > 0 &&
      p.pl_orbper > 0
  );

  const keplerReference = useMemo(() => {
    if (orbitalPlanets.length === 0) return [];

    const axes = orbitalPlanets.map(p => p.pl_orbsmax!);
    const minAxis = Math.min(...axes);
    const maxAxis = Math.max(...axes);

    return Array.from({ length: 100 }, (_, i) => {
      const fraction = i / 99;

      // Logarithmically spaced orbital distances
      const a = 10 ** (
        Math.log10(minAxis) +
        fraction * (Math.log10(maxAxis) - Math.log10(minAxis))
      );

      // Kepler's third law, assuming a 1-solar-mass star
      const period = 365.25 * Math.pow(a, 1.5);

      return { a, period };
    });
  }, [orbitalPlanets]);

  const discoveryTimeline = useMemo(() => {
    const counts: Record<number, Record<string, number>> = {};

    filteredPlanets.forEach(planet => {
      if (planet.disc_year == null) return;

      const year = planet.disc_year;
      const method = planet.discoverymethod;

      if (!counts[year]) counts[year] = {};
      if (!counts[year][method]) counts[year][method] = 0;

      counts[year][method] += 1;
    });

    const years = Object.keys(counts)
      .map(Number)
      .sort((a, b) => a - b);

    return {
      years,
      methods: methods.filter(m => m !== "All"),
      counts
    };
  }, [filteredPlanets, methods]);

  const radiusDistribution = useMemo(() => {
    const radii = filteredPlanets
      .map(p => p.pl_rade)
      .filter((r): r is number => r != null && r > 0);

    if (radii.length === 0) {
      return { centers: [], widths: [], counts: [], total: 0 };
    }

    const binCount = 30;
    const minLog = Math.log10(Math.min(...radii));
    const maxLog = Math.log10(Math.max(...radii));

    const edges = Array.from({ length: binCount + 1 }, (_, i) =>
      10 ** (minLog + (i / binCount) * (maxLog - minLog))
    );

    const counts = Array(binCount).fill(0);

    radii.forEach(radius => {
      let index = Math.floor(
        ((Math.log10(radius) - minLog) / (maxLog - minLog)) * binCount
      );

      index = Math.min(index, binCount - 1);
      counts[index] += 1;
    });

    return {
      centers: edges.slice(0, -1).map((edge, i) =>
        Math.sqrt(edge * edges[i + 1])
      ),
      widths: edges.slice(0, -1).map((edge, i) =>
        edges[i + 1] - edge
      ),
      counts,
      total: radii.length
    };
  }, [filteredPlanets]);

  const systems = useMemo(
    () => new Set(planets.map(p => p.hostname)).size,
    [planets]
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
          <span className="stat-label">MASS–RADIUS DATA</span>
          <strong>{chartPlanets.length.toLocaleString()}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">DISCOVERY METHODS</span>
          <strong>{methods.length - 1}</strong>
        </div>
      </section>

      <section className="content-grid">
        <div className="chart-stack">

          {/* Mass vs. radius chart */}
          <div className="chart-detail-row">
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
                  margin: { l: 90, r: 25, t: 20, b: 90 },
                  xaxis: {
                    title: {
                      text: "Planet radius (Earth radii)",
                      standoff: 20
                    },
                    type: "log",
                    gridcolor: "#263746",
                    zeroline: false
                  },
                  yaxis: {
                    title: {
                      text: "Planet mass (Earth masses)",
                      standoff: 20
                    },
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
                  const name = String(event.points[0].text);
                  const planet = chartPlanets.find(p => p.pl_name === name);
                  if (planet) {
                    setSelectedPlanet(planet);
                    setActiveChart("mass");
                  }
                }}
              />

              <div className="chart-footer">
                Showing {chartPlanets.length.toLocaleString()} planets with both mass and radius measurements.
                Select a point to inspect a planet.
              </div>
            </div>

            {activeChart === "mass" && (
              <PlanetDetails planet={selectedPlanet} />
            )}
          </div>

          {/* Orbital period vs. semi-major axis chart */}
          <div className="chart-detail-row">
            <div className="chart-card">
              <div className="card-heading">
                <div>
                  <div className="eyebrow">ORBITAL PROPERTIES</div>
                  <h2>Orbital period vs. semi-major axis</h2>
                  <p>Exploring the relationship between orbital distance and orbital period.</p>
                </div>
              </div>

              <Plot
                data={[
                  {
                    x: orbitalPlanets.map(p => p.pl_orbsmax),
                    y: orbitalPlanets.map(p => p.pl_orbper),
                    text: orbitalPlanets.map(p => p.pl_name),
                    customdata: orbitalPlanets.map(p => [
                      p.hostname, p.discoverymethod
                    ]),
                    type: "scatter",
                    mode: "markers",
                    name: "Confirmed exoplanets",
                    marker: {
                      size: 7,
                      color: "#d69b65",
                      opacity: 0.68,
                      line: { width: 0.4, color: "#f0d0ad" }
                    },
                    hovertemplate:
                      "<b>%{text}</b><br>" +
                      "Semi-major axis: %{x:.4f} AU<br>" +
                      "Orbital period: %{y:.2f} days<br>" +
                      "Host: %{customdata[0]}<br>" +
                      "Method: %{customdata[1]}<extra></extra>"
                  },
                  {
                    x: keplerReference.map(p => p.a),
                    y: keplerReference.map(p => p.period),
                    type: "scatter",
                    mode: "lines",
                    name: "Kepler reference (1 solar mass)",
                    line: {
                      color: "#e6edf5",
                      width: 2,
                      dash: "dash"
                    },
                    hovertemplate:
                      "1 solar-mass reference<br>" +
                      "Semi-major axis: %{x:.3f} AU<br>" +
                      "Orbital period: %{y:.2f} days<extra></extra>"
                  }
                ]}
                layout={{
                  autosize: true,
                  paper_bgcolor: "rgba(0,0,0,0)",
                  plot_bgcolor: "rgba(0,0,0,0)",
                  font: { color: "#b8c5d1", family: "Inter, sans-serif" },
                  margin: { l: 90, r: 25, t: 20, b: 100 },
                  xaxis: {
                    title: {
                      text: "Semi-major axis (AU)",
                      standoff: 20
                    },
                    type: "log",
                    gridcolor: "#263746",
                    zeroline: false
                  },
                  yaxis: {
                    title: {
                      text: "Orbital period (days)",
                      standoff: 20
                    },
                    type: "log",
                    gridcolor: "#263746",
                    zeroline: false
                  },
                  hoverlabel: {
                    bgcolor: "#172635",
                    bordercolor: "#496579",
                    font: { color: "#ffffff" }
                  },
                  showlegend: true,
                  legend: {
                    orientation: "h",
                    y: -0.2,
                    x: 0
                  }
                }}
                config={{ responsive: true, displaylogo: false }}
                useResizeHandler
                style={{ width: "100%", height: "420px" }}
                onClick={(event) => {
                  const name = String(event.points[0].text);
                  const planet = orbitalPlanets.find(p => p.pl_name === name);
                  if (planet) {
                    setSelectedPlanet(planet);
                    setActiveChart("orbital");
                  }
                }}
              />

              <div className="chart-footer">
                Showing {orbitalPlanets.length.toLocaleString()} planets with both orbital measurements.
                Select a point to inspect a planet.
              </div>
            </div>

            {activeChart === "orbital" && (
              <PlanetDetails planet={selectedPlanet} />
            )}
          </div>

          {/* Discovery timeline */}
          <div className="chart-card">
            <div className="card-heading">
              <div>
                <div className="eyebrow">DISCOVERY HISTORY</div>
                <h2>Exoplanet discoveries over time</h2>
                <p>Annual number of confirmed planets, grouped by discovery method.</p>
              </div>
            </div>

            <Plot
              data={discoveryTimeline.methods.map(method => ({
                x: discoveryTimeline.years,
                y: discoveryTimeline.years.map(
                  year => discoveryTimeline.counts[year]?.[method] ?? 0
                ),
                name: method,
                type: "bar" as const,
                hovertemplate:
                  "Year: %{x}<br>" +
                  "Planets: %{y}<br>" +
                  `Method: ${method}<extra></extra>`
              }))}
              layout={{
                autosize: true,
                barmode: "stack",
                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(0,0,0,0)",
                font: { color: "#b8c5d1", family: "Inter, sans-serif" },
                margin: { l: 90, r: 25, t: 20, b: 120 },
                xaxis: {
                  title: {
                    text: "Discovery year",
                    standoff: 20
                  },
                  dtick: 1,
                  gridcolor: "#263746",
                  zeroline: false
                },
                yaxis: {
                  title: {
                    text: "Number of confirmed planets",
                    standoff: 20
                  },
                  gridcolor: "#263746",
                  zeroline: false
                },
                legend: {
                  orientation: "h",
                  y: -0.22,
                  x: 0
                },
                hoverlabel: {
                  bgcolor: "#172635",
                  bordercolor: "#496579",
                  font: { color: "#ffffff" }
                }
              }}
              config={{ responsive: true, displaylogo: false }}
              useResizeHandler
              style={{ width: "100%", height: "430px" }}
            />

            <div className="chart-footer">
              Annual discoveries are grouped by the method used to detect each planet.
            </div>
          </div>

          {/* Planet radius distribution */}
          <div className="chart-card">
            <div className="card-heading">
              <div>
                <div className="eyebrow">PLANET POPULATION</div>
                <h2>Distribution of planet radii</h2>
                <p>How frequently different planet sizes occur in the confirmed catalogue.</p>
              </div>
            </div>

            <Plot
              data={[{
                x: radiusDistribution.centers,
                y: radiusDistribution.counts,
                width: radiusDistribution.widths,
                type: "bar",
                marker: {
                  color: "#78b8cb",
                  line: { color: "#b8e2eb", width: 0.5 }
                },
                hovertemplate:
                  "Radius: %{x:.2f} Earth radii<br>" +
                  "Planets: %{y}<extra></extra>"
              }]}
              layout={{
                autosize: true,
                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(0,0,0,0)",
                font: { color: "#b8c5d1", family: "Inter, sans-serif" },
                margin: { l: 90, r: 25, t: 20, b: 90 },
                xaxis: {
                  title: {
                    text: "Planet radius (Earth radii)",
                    standoff: 20
                  },
                  type: "log",
                  gridcolor: "#263746",
                  zeroline: false
                },
                yaxis: {
                  title: {
                    text: "Number of planets",
                    standoff: 20
                  },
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
              style={{ width: "100%", height: "430px" }}
            />

            <div className="chart-footer">
              Showing {radiusDistribution.total.toLocaleString()} planets with available radius measurements.
            </div>
          </div>

          {/* Planetary system architecture */}
          <div className="chart-detail-row">
            <div className="chart-card">
              <div className="card-heading">
                <div>
                  <div className="eyebrow">PLANETARY SYSTEMS</div>
                  <h2>System architecture</h2>
                  <p>Explore the orbital arrangement of planets around a selected host star.</p>
                </div>

                <label className="filter">
                  <span>Select host star</span>
                  <select
                    value={selectedHost}
                    onChange={e => setSelectedHost(e.target.value)}
                  >
                    {systemHosts.map(system => (
                      <option key={system.hostname} value={system.hostname}>
                        {system.hostname} ({system.count} planets)
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {selectedSystemPlanets.length > 0 ? (
                <Plot
                  data={[{
                    x: selectedSystemPlanets.map(p => p.pl_orbsmax),
                    y: selectedSystemPlanets.map(() => 0),
                    text: selectedSystemPlanets.map(p => p.pl_name),
                    customdata: selectedSystemPlanets.map(p => [
                      p.pl_rade,
                      p.pl_bmasse,
                      p.pl_orbper,
                      p.pl_eqt,
                      p.discoverymethod,
                      p.disc_year
                    ]),
                    mode: "markers+text",
                    type: "scatter",
                    textposition: "top center",
                    marker: {
                      size: selectedSystemPlanets.map(p =>
                        p.pl_rade != null
                          ? Math.max(12, Math.min(38, p.pl_rade * 5))
                          : 12
                      ),
                      color: "#78b8cb",
                      line: { color: "#d4edf3", width: 1 }
                    },
                    hovertemplate:
                      "<b>%{text}</b><br>" +
                      "Semi-major axis: %{x:.4f} AU<br>" +
                      "Radius: %{customdata[0]} Earth radii<br>" +
                      "Mass: %{customdata[1]} Earth masses<br>" +
                      "Orbital period: %{customdata[2]} days<br>" +
                      "Equilibrium temperature: %{customdata[3]} K<br>" +
                      "Discovery method: %{customdata[4]}<br>" +
                      "Discovery year: %{customdata[5]}<extra></extra>"
                  }]}
                  layout={{
                    autosize: true,
                    paper_bgcolor: "rgba(0,0,0,0)",
                    plot_bgcolor: "rgba(0,0,0,0)",
                    font: { color: "#b8c5d1", family: "Inter, sans-serif" },
                    margin: { l: 40, r: 30, t: 70, b: 85 },
                    xaxis: {
                      title: {
                        text: "Semi-major axis (AU)",
                        standoff: 20
                      },
                      type: "log",
                      gridcolor: "#263746",
                      zeroline: false
                    },
                    yaxis: {
                      visible: false,
                      range: [-1, 1]
                    },
                    showlegend: false,
                    hoverlabel: {
                      bgcolor: "#172635",
                      bordercolor: "#496579",
                      font: { color: "#ffffff" }
                    }
                  }}
                  config={{ responsive: true, displaylogo: false }}
                  useResizeHandler
                  style={{ width: "100%", height: "300px" }}
                  onClick={(event) => {
                    const name = String(event.points[0].text);
                    const planet = selectedSystemPlanets.find(
                      p => p.pl_name === name
                    );
                    if (planet) {
                      setSelectedPlanet(planet);
                      setActiveChart("system");
                    }
                  }}
                />
              ) : (
                <div className="empty-detail">
                  No orbital distance measurements available for this system.
                </div>
              )}

              <div className="chart-footer">
                {selectedSystemPlanets.length} planets with available orbital distances.
                Marker sizes indicate relative radius (not to scale).
                Semi-major axes are shown on a logarithmic scale.
              </div>
            </div>

            {activeChart === "system" && (
              <PlanetDetails planet={selectedPlanet} />
            )}
          </div>

        </div>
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
