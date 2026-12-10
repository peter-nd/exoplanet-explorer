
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
  pl_rade_source: string | null;
  pl_bmasse_source: string | null;
  st_teff: number | null;
  st_rad: number | null;
  st_mass: number | null;
  st_lum: number | null;
  st_lum_solar: number | null;
  st_lum_calculated: number | null;
  ra: number | null;
  dec: number | null;
  sy_dist: number | null;
  hz_conservative_inner_au: number | null;
  hz_conservative_outer_au: number | null;
  hz_optimistic_inner_au: number | null;
  hz_optimistic_outer_au: number | null;
  hz_status: "Conservative" | "Optimistic" | "Outside" | "Unknown";
  discoverymethod: string;
  disc_year: number | null;
  sy_pnum: number | null;
};

type PeriodRatio = {
  pairLabel: string;
  innerName: string;
  outerName: string;
  innerPeriod: number;
  outerPeriod: number;
  ratio: number;
};

type SystemMetrics = {
  visiblePlanetCount: number;
  relativeExtent: number | null;
  periodRatios: PeriodRatio[];
  geometricMeanPeriodRatio: number | null;
};

type SystemLocation = {
  hostname: string;
  x: number;
  y: number;
  z: number;
  distance: number;
  planetCount: number;
};

const chartTheme = {
  text: "#334155",
  title: "#0f172a",
  grid: "#e2e8f0",
  axis: "#94a3b8",
  tooltip: "#1e293b",
  blue: "#168aad",
  blueLight: "#b8e2eb",
  orange: "#d97736",
};

const plotLayoutDefaults = {
  autosize: true,
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { color: chartTheme.text, family: "Inter, sans-serif" }
};

const plotHoverLabel = {
  bgcolor: chartTheme.tooltip,
  bordercolor: chartTheme.tooltip,
  font: { color: "#ffffff" }
};

const axisDefaults = {
  tickfont: { color: chartTheme.text },
  gridcolor: chartTheme.grid,
  linecolor: chartTheme.axis,
  zeroline: false
};

const plotConfig = { responsive: true, displaylogo: false };

const discoveryMethodColors: Record<string, string> = {
  "Transit": "#2878B5",
  "Radial Velocity": "#E07A3F",
  "Microlensing": "#2A9D8F",
  "Imaging": "#8E6CBE",
  "Transit Timing Variations": "#D65A8A",
  "Eclipse Timing Variations": "#C49A32",
  "Orbital Brightness Modulation": "#64748B",
  "Astrometry": "#27A3A0",
  "Pulsar Timing": "#5661A8",
  "Pulsation Timing Variations": "#A65FA5",
  "Disk Kinematics": "#95654D",
  "Solar System": "#166534"
};

const fallbackColors = [
  "#2878B5",
  "#E07A3F",
  "#2A9D8F",
  "#8E6CBE",
  "#D65A8A",
  "#C49A32"
];

function getDiscoveryMethodColor(method: string, index: number) {
  return discoveryMethodColors[method] ??
    fallbackColors[index % fallbackColors.length];
}

function getMassRadiusMarker(planet: Planet) {
  const radiusCalculated = planet.pl_rade_source === "Calculated Value";
  const massCalculated = planet.pl_bmasse_source === "Calculated Value";
  const hasUnknownSource =
    planet.pl_rade_source === "Reference unavailable" ||
    planet.pl_bmasse_source === "Reference unavailable" ||
    planet.pl_rade_source == null ||
    planet.pl_bmasse_source == null;

  if (radiusCalculated && massCalculated) return "square";
  if (radiusCalculated) return "triangle-up";
  if (massCalculated) return "diamond";
  return hasUnknownSource ? "circle-open" : "circle";
}

function makeSolarSystemPlanet(
  name: string,
  radius: number,
  mass: number,
  density: number,
  period: number,
  semiMajorAxis: number,
  hzStatus: Planet["hz_status"]
): Planet {
  return {
    pl_name: name,
    hostname: "Sun",
    pl_rade: radius,
    pl_bmasse: mass,
    pl_dens: density,
    pl_orbper: period,
    pl_orbsmax: semiMajorAxis,
    pl_eqt: null,
    pl_bmassprov: null,
    pl_rade_source: null,
    pl_bmasse_source: null,
    st_teff: 5772,
    st_rad: 1,
    st_mass: 1,
    st_lum: 0,
    st_lum_solar: 1,
    st_lum_calculated: 1,
    ra: null,
    dec: null,
    sy_dist: null,
    hz_conservative_inner_au: 0.993,
    hz_conservative_outer_au: 1.689,
    hz_optimistic_inner_au: 0.750,
    hz_optimistic_outer_au: 1.766,
    hz_status: hzStatus,
    discoverymethod: "Solar System",
    disc_year: null,
    sy_pnum: 8
  };
}

const solarSystemPlanets: Planet[] = [
  makeSolarSystemPlanet("Mercury", 0.383, 0.0553, 5.43, 87.969, 0.3871, "Outside"),
  makeSolarSystemPlanet("Venus", 0.950, 0.815, 5.24, 224.701, 0.7233, "Outside"),
  makeSolarSystemPlanet("Earth", 1, 1, 5.514, 365.256, 1, "Conservative"),
  makeSolarSystemPlanet("Mars", 0.532, 0.107, 3.93, 686.98, 1.5237, "Optimistic"),
  makeSolarSystemPlanet("Jupiter", 11.21, 317.8, 1.326, 4332.59, 5.2044, "Outside"),
  makeSolarSystemPlanet("Saturn", 9.45, 95.16, 0.687, 10759.22, 9.5826, "Outside"),
  makeSolarSystemPlanet("Uranus", 4.01, 14.54, 1.27, 30688.5, 19.2184, "Outside"),
  makeSolarSystemPlanet("Neptune", 3.88, 17.15, 1.638, 60182, 30.11, "Outside")
];

function getSystemLocation(
  hostname: string,
  ra: number,
  dec: number,
  distance: number,
  planetCount: number
): SystemLocation {
  const rightAscension = ra * Math.PI / 180;
  const declination = dec * Math.PI / 180;
  const projectedDistance = distance * Math.cos(declination);

  return {
    hostname,
    x: projectedDistance * Math.cos(rightAscension),
    y: projectedDistance * Math.sin(rightAscension),
    z: distance * Math.sin(declination),
    distance,
    planetCount
  };
}

function getKeplerPeriodDays(semiMajorAxis: number, stellarMass: number) {
  return 365.25 * Math.sqrt(Math.pow(semiMajorAxis, 3) / stellarMass);
}

function getQuantile(sortedValues: number[], quantile: number) {
  const position = (sortedValues.length - 1) * quantile;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  const fraction = position - lowerIndex;

  return sortedValues[lowerIndex] * (1 - fraction) +
    sortedValues[upperIndex] * fraction;
}

// Calculate ratios only between genuinely adjacent planets,
// ordered by semi-major axis in the full planetary system.
function calculateAdjacentPeriodRatios(
  fullSystemPlanets: Planet[],
  visiblePlanetNames: Set<string>
): PeriodRatio[] {
  const sorted = [...fullSystemPlanets]
    .filter(p => p.pl_orbsmax != null && p.pl_orbsmax > 0)
    .sort((a, b) => a.pl_orbsmax! - b.pl_orbsmax!);

  const ratios: PeriodRatio[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const inner = sorted[i];
    const outer = sorted[i + 1];

    // Both planets must be visible and have valid orbital periods.
    if (
      !visiblePlanetNames.has(inner.pl_name) ||
      !visiblePlanetNames.has(outer.pl_name) ||
      inner.pl_orbper == null ||
      inner.pl_orbper <= 0 ||
      outer.pl_orbper == null ||
      outer.pl_orbper <= 0
    ) {
      continue;
    }

    const ratio = outer.pl_orbper / inner.pl_orbper;

    if (!Number.isFinite(ratio) || ratio <= 0) continue;

    ratios.push({
      pairLabel: `${i + 1}–${i + 2}`,
      innerName: inner.pl_name,
      outerName: outer.pl_name,
      innerPeriod: inner.pl_orbper,
      outerPeriod: outer.pl_orbper,
      ratio
    });
  }

  return ratios;
}

// Calculate summary values for one system.
function calculateSystemMetrics(
  fullSystemPlanets: Planet[],
  visibleSystemPlanets: Planet[]
): SystemMetrics {
  const sortedFull = [...fullSystemPlanets]
    .filter(p => p.pl_orbsmax != null && p.pl_orbsmax > 0)
    .sort((a, b) => a.pl_orbsmax! - b.pl_orbsmax!);

  const visibleNames = new Set(
    visibleSystemPlanets.map(p => p.pl_name)
  );

  const periodRatios = calculateAdjacentPeriodRatios(
    sortedFull,
    visibleNames
  );

  const innermostAxis = sortedFull[0]?.pl_orbsmax;

  const relativeExtent =
    innermostAxis != null && visibleSystemPlanets.length > 0
      ? Math.max(
          ...visibleSystemPlanets.map(
            p => p.pl_orbsmax! / innermostAxis
          )
        )
      : null;

  const geometricMeanPeriodRatio =
    periodRatios.length > 0
      ? Math.exp(
          periodRatios.reduce(
            (sum, pair) => sum + Math.log(pair.ratio),
            0
          ) / periodRatios.length
        )
      : null;

  return {
    visiblePlanetCount: visibleSystemPlanets.length,
    relativeExtent,
    periodRatios,
    geometricMeanPeriodRatio
  };
}

function getPlanetsInViewport(
  systemPlanets: Planet[],
  innermostAxis: number | undefined,
  absoluteScale: boolean,
  range: [number, number] | null
) {
  if (range == null) return systemPlanets;

  const baseAxis = innermostAxis ?? systemPlanets[0]?.pl_orbsmax ?? 1;
  return systemPlanets.filter(planet => {
    const distance = absoluteScale
      ? planet.pl_orbsmax!
      : planet.pl_orbsmax! / baseAxis;
    return distance >= range[0] && distance <= range[1];
  });
}

function getPlanetRadiusRange(
  systemPlanets: Planet[]
): [number, number] | null {
  const radii = systemPlanets
    .map(planet => planet.pl_rade)
    .filter((radius): radius is number => radius != null && radius > 0);

  return radii.length > 0
    ? [Math.min(...radii), Math.max(...radii)]
    : null;
}

function formatRange(inner: number | null, outer: number | null) {
  return inner == null || outer == null
    ? null
    : `${inner.toFixed(3)}–${outer.toFixed(3)}`;
}

function PlanetDetails({ planet }: { planet: Planet | null }) {
  const details: [string, string | number | null, string?][] = planet ? [
    ["Radius", planet.pl_rade, "Earth radii"],
    ["Mass", planet.pl_bmasse, "Earth masses"],
    ["Density", planet.pl_dens, "g/cm³"],
    ["Orbital period", planet.pl_orbper, "days"],
    ["Semi-major axis", planet.pl_orbsmax, "AU"],
    ["Equilibrium temperature", planet.pl_eqt, "K"],
    ["Discovery method", planet.discoverymethod],
    ["Discovery year", planet.disc_year],
    ["Mass provenance", planet.pl_bmassprov],
    ["Radius reference status", planet.pl_rade_source],
    ["Mass reference status", planet.pl_bmasse_source],
    ["Planets in system", planet.sy_pnum],
    ["Stellar temperature", planet.st_teff, "K"],
    ["Stellar radius", planet.st_rad, "Solar radii"],
    ["Stellar mass", planet.st_mass, "Solar masses"],
    ["Stellar luminosity", planet.st_lum_solar ?? planet.st_lum_calculated, "Solar luminosities"],
    ["HZ screening", planet.hz_status],
    ["Conservative HZ", formatRange(planet.hz_conservative_inner_au, planet.hz_conservative_outer_au), "AU"],
    ["Optimistic HZ", formatRange(planet.hz_optimistic_inner_au, planet.hz_optimistic_outer_au), "AU"]
  ] : [];

  return (
    <aside className="detail-card">
      <div className="eyebrow">PLANET DETAILS</div>

      {planet ? (
        <>
          <h2>{planet.pl_name}</h2>
          <p className="detail-host">{planet.hostname}</p>
          <div className="detail-list">
            {details.map(([label, value, unit]) => (
              <Detail key={label} label={label} value={value} unit={unit} />
            ))}
          </div>
        </>
      ) : (
        <div className="empty-detail">
          <p>Select a planet in a chart to see its details.</p>
        </div>
      )}
    </aside>
  );
}

// Reusable plot for one planetary system.
function SystemArchitecturePlot({
  host,
  systemPlanets,
  innermostAxis,
  axisRange,
  absoluteScale,
  sharedRadiusRange,
  normalizeMarkerSizes,
  markerScaleRevision,
  allMethods,
  selectedPlanet,
  onSelect
}: {
  host: string;
  systemPlanets: Planet[];
  innermostAxis: number | undefined;
  axisRange: [number, number];
  absoluteScale: boolean;
  sharedRadiusRange: [number, number] | null;
  normalizeMarkerSizes: boolean;
  markerScaleRevision: number;
  allMethods: string[];
  selectedPlanet: Planet | null;
  onSelect: (planet: Planet) => void;
}) {
  const [viewportRange, setViewportRange] =
    useState<[number, number] | null>(null);

  if (systemPlanets.length === 0) {
    return (
      <div className="empty-detail" style={{ minHeight: "280px" }}>
        <p>No planets with orbital distances are available under the current filter.</p>
      </div>
    );
  }

  const baseAxis = innermostAxis ?? systemPlanets[0].pl_orbsmax!;
  const plotPlanets = getPlanetsInViewport(
    systemPlanets,
    innermostAxis,
    absoluteScale,
    viewportRange
  );
  const systemRadiusRange = getPlanetRadiusRange(plotPlanets);

  const orbitalDistances = plotPlanets.map(
    p => absoluteScale ? p.pl_orbsmax! : p.pl_orbsmax! / baseAxis
  );
  const hzPlanet = systemPlanets.find(p =>
    p.hz_optimistic_inner_au != null &&
    p.hz_optimistic_outer_au != null &&
    p.hz_conservative_inner_au != null &&
    p.hz_conservative_outer_au != null
  );
  const toPlotDistance = (distance: number) =>
    absoluteScale ? distance : distance / baseAxis;
  const hzShapes = hzPlanet
    ? [
        {
          type: "rect" as const,
          xref: "x" as const,
          yref: "paper" as const,
          x0: toPlotDistance(hzPlanet.hz_optimistic_inner_au!),
          x1: toPlotDistance(hzPlanet.hz_optimistic_outer_au!),
          y0: 0,
          y1: 1,
          fillcolor: "rgba(42, 157, 143, 0.08)",
          line: { width: 0 },
          layer: "below" as const
        },
        {
          type: "rect" as const,
          xref: "x" as const,
          yref: "paper" as const,
          x0: toPlotDistance(hzPlanet.hz_conservative_inner_au!),
          x1: toPlotDistance(hzPlanet.hz_conservative_outer_au!),
          y0: 0,
          y1: 1,
          fillcolor: "rgba(42, 157, 143, 0.16)",
          line: { width: 0 },
          layer: "below" as const
        }
      ]
    : [];

  return (
    <Plot
      data={[{
        x: orbitalDistances,
        y: plotPlanets.map(() => 0),
        text: plotPlanets.map(p => p.pl_name),
        customdata: plotPlanets.map(p => [
          p.pl_orbsmax,
          p.pl_rade,
          p.pl_bmasse,
          p.pl_orbper,
          p.pl_eqt,
          p.discoverymethod,
          p.disc_year,
          p.hz_status,
          p.st_teff,
          p.hz_conservative_inner_au,
          p.hz_conservative_outer_au,
          p.hz_optimistic_inner_au,
          p.hz_optimistic_outer_au
        ]),
        type: "scatter",
        mode: "markers",
        marker: {
          size: plotPlanets.map(p => {
            if (p.pl_rade == null || p.pl_rade <= 0) return 6;
            const radiusRange =
              normalizeMarkerSizes || viewportRange != null
                ? systemRadiusRange
                : sharedRadiusRange;
            if (radiusRange == null) return 6;

            const maxRadius = radiusRange[1];
            return Math.max(
              6,
              Math.min(38, 6 + (p.pl_rade / maxRadius) * 32)
            );
          }),
          color: plotPlanets.map(p =>
            getDiscoveryMethodColor(
              p.discoverymethod,
              allMethods.indexOf(p.discoverymethod)
            )
          ),
          opacity: 0.85,
          line: {
            width: plotPlanets.map(p =>
              selectedPlanet?.pl_name === p.pl_name ? 3 : 1
            ),
            color: plotPlanets.map(p =>
              selectedPlanet?.pl_name === p.pl_name
                ? "#e76f51"
                : "#ffffff"
            )
          }
        },
        hovertemplate:
          "<b>%{text}</b><br>" +
          (absoluteScale
            ? "Orbital distance: %{x:.4f} AU<br>"
            : "Relative distance: %{x:.2f} × innermost orbit<br>") +
          (absoluteScale
            ? ""
            : "Orbital distance: %{customdata[0]:.4f} AU<br>") +
          "Radius: %{customdata[1]} Earth radii<br>" +
          "Mass: %{customdata[2]} Earth masses<br>" +
          "Orbital period: %{customdata[3]} days<br>" +
          "Equilibrium temperature: %{customdata[4]} K<br>" +
          "Discovery method: %{customdata[5]}<br>" +
          "Discovery year: %{customdata[6]}<br>" +
          "HZ screening: %{customdata[7]}<br>" +
          "Stellar temperature: %{customdata[8]} K<extra></extra>"
      }]}
      revision={markerScaleRevision}
      layout={{
        ...plotLayoutDefaults,
        uirevision: `${host}-${absoluteScale ? "au" : "relative"}`,
        dragmode: "zoom",
        margin: { l: 35, r: 20, t: 65, b: 85 },
        xaxis: {
          title: {
            text: absoluteScale
              ? "Orbital distance (AU)"
              : "Relative orbital distance (innermost = 1)",
            standoff: 15,
            font: { color: chartTheme.title, size: 11 }
          },
          ...axisDefaults,
          type: "log",
          range: axisRange,
        },
        yaxis: {
          visible: false,
          range: [-1, 1]
        },
        shapes: hzShapes,
        showlegend: false,
        hoverlabel: plotHoverLabel
      }}
      config={plotConfig}
      useResizeHandler
      style={{ width: "100%", height: "300px" }}
      onRelayout={event => {
        if (event["xaxis.autorange"] === true) {
          setViewportRange(null);
          return;
        }

        const rangeStart = event["xaxis.range[0]"];
        const rangeEnd = event["xaxis.range[1]"];
        if (
          typeof rangeStart === "number" &&
          Number.isFinite(rangeStart) &&
          typeof rangeEnd === "number" &&
          Number.isFinite(rangeEnd)
        ) {
          const lowerBound = 10 ** Math.min(rangeStart, rangeEnd);
          const upperBound = 10 ** Math.max(rangeStart, rangeEnd);
          setViewportRange([lowerBound, upperBound]);
        }
      }}
      onClick={event => {
        const name = String(event.points[0]?.text ?? "");
        const planet = plotPlanets.find(p => p.pl_name === name);
        if (planet) onSelect(planet);
      }}
    />
  );
}

function SystemMetricPanel({
  host,
  metrics,
  accent
}: {
  host: string;
  metrics: SystemMetrics;
  accent: string;
}) {
  const extentLabel =
    metrics.relativeExtent == null
      ? "—"
      : `${metrics.relativeExtent.toFixed(2)}×`;

  const ratioLabel =
    metrics.geometricMeanPeriodRatio == null
      ? "—"
      : `${metrics.geometricMeanPeriodRatio.toFixed(2)}×`;

  const cells = [
    {
      label: "PLANETS SHOWN",
      value: metrics.visiblePlanetCount.toString()
    },
    {
      label: "RELATIVE ORBITAL EXTENT",
      value: extentLabel
    },
    {
      label: "GEOMETRIC MEAN PERIOD RATIO",
      value: ratioLabel
    },
    {
      label: "ADJACENT PAIRS AVAILABLE",
      value: metrics.periodRatios.length.toString()
    }
  ];

  return (
    <div
      style={{
        borderTop: "1px solid #e2e8f0",
        marginTop: "12px",
        paddingTop: "14px"
      }}
    >
      <div
        style={{
          fontSize: "12px",
          fontWeight: 700,
          color: accent,
          marginBottom: "12px"
        }}
      >
        {host}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "10px"
        }}
      >
        {cells.map(cell => (
          <div
            key={cell.label}
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "12px",
              minWidth: 0
            }}
          >
            <div
              style={{
                color: "#64748b",
                fontSize: "9px",
                fontWeight: 700,
                letterSpacing: "0.6px",
                marginBottom: "7px"
              }}
            >
              {cell.label}
            </div>
            <div
              style={{
                color: "#0f172a",
                fontSize: "19px",
                fontWeight: 650
              }}
            >
              {cell.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState<
    "explore" | "compare" | "map"
  >("explore");
  const [mapDistanceLimit, setMapDistanceLimit] = useState(50);
  const [method, setMethod] = useState("All");
  const [earthLikeOnly, setEarthLikeOnly] = useState(false);
  const [earthLikeRanges, setEarthLikeRanges] = useState({
    minRadius: 0.5,
    maxRadius: 1.5,
    minTemperature: 200,
    maxTemperature: 320
  });
  const [hzFilter, setHzFilter] = useState<
    "All" | "Conservative" | "Optimistic" | "Outside" | "Unknown"
  >("All");
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  const [selectedHost, setSelectedHost] = useState("");
  const [absoluteSystemScale, setAbsoluteSystemScale] = useState(false);
  const [normalizePlanetMarkers, setNormalizePlanetMarkers] = useState(false);
  const [markerScaleRevision, setMarkerScaleRevision] = useState(0);
  const [showResidualOutliers, setShowResidualOutliers] = useState(false);
  const [activeChart, setActiveChart] = useState<
    "mass" | "orbital" | "system"
  >("mass");

  useEffect(() => {
    fetch("/data/exoplanets.json")
      .then(response => {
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
    () => [
      "All",
      ...Array.from(new Set(planets.map(p => p.discoverymethod))).sort()
    ],
    [planets]
  );

  const allDiscoveryMethods = methods.filter(m => m !== "All");

  const methodFilteredPlanets = useMemo(
    () => planets.filter(
      p => method === "All" || p.discoverymethod === method
    ),
    [planets, method]
  );

  const planetsWithCandidateMeasurements = useMemo(
    () => methodFilteredPlanets.filter(
      p => p.pl_rade != null && p.pl_eqt != null
    ),
    [methodFilteredPlanets]
  );

  const earthLikeRangesValid =
    Number.isFinite(earthLikeRanges.minRadius) &&
    Number.isFinite(earthLikeRanges.maxRadius) &&
    Number.isFinite(earthLikeRanges.minTemperature) &&
    Number.isFinite(earthLikeRanges.maxTemperature) &&
    earthLikeRanges.minRadius <= earthLikeRanges.maxRadius &&
    earthLikeRanges.minTemperature <= earthLikeRanges.maxTemperature;

  const earthLikeCandidates = useMemo(
    () => earthLikeRangesValid
      ? planetsWithCandidateMeasurements.filter(
          p =>
            p.pl_rade! > 0 &&
            p.pl_eqt! > 0 &&
            p.pl_rade! >= earthLikeRanges.minRadius &&
            p.pl_rade! <= earthLikeRanges.maxRadius &&
            p.pl_eqt! >= earthLikeRanges.minTemperature &&
            p.pl_eqt! <= earthLikeRanges.maxTemperature
        )
      : [],
    [planetsWithCandidateMeasurements, earthLikeRanges, earthLikeRangesValid]
  );

  const screenedPlanets = earthLikeOnly
    ? earthLikeCandidates
    : methodFilteredPlanets;

  const fullyFilteredPlanets = earthLikeRangesValid
    ? earthLikeCandidates
        .filter(p => method === "All" || p.discoverymethod === method)
        .filter(p =>
          hzFilter === "All"
            ? true
            : hzFilter === "Optimistic"
              ? p.hz_status === "Conservative" || p.hz_status === "Optimistic"
              : p.hz_status === hzFilter
        )
    : methodFilteredPlanets.filter(p =>
        hzFilter === "All"
          ? true
          : hzFilter === "Optimistic"
            ? p.hz_status === "Conservative" || p.hz_status === "Optimistic"
            : p.hz_status === hzFilter
      );

  const filteredPlanets =
    earthLikeOnly && hzFilter !== "All"
      ? screenedPlanets.filter(p =>
          hzFilter === "Optimistic"
            ? p.hz_status === "Conservative" || p.hz_status === "Optimistic"
            : p.hz_status === hzFilter
        )
      : screenedPlanets;

  const chartPlanets = filteredPlanets.filter(
    p =>
      p.pl_rade != null &&
      p.pl_bmasse != null &&
      p.pl_rade > 0 &&
      p.pl_bmasse > 0
  );

  const chartMethods = Array.from(
    new Set(chartPlanets.map(p => p.discoverymethod))
  ).sort();

  const orbitalPlanets = filteredPlanets.filter(
    p =>
      p.pl_orbsmax != null &&
      p.pl_orbper != null &&
      p.pl_orbsmax > 0 &&
      p.pl_orbper > 0
  );

  const residualPlanets = orbitalPlanets.filter(
    p =>
      p.st_mass != null &&
      Number.isFinite(p.st_mass) &&
      p.st_mass > 0
  );

  const orbitalMethods = Array.from(
    new Set(residualPlanets.map(p => p.discoverymethod))
  ).sort();

  const residualPoints = residualPlanets.map(planet => {
    const referencePeriod = getKeplerPeriodDays(
      planet.pl_orbsmax!,
      planet.st_mass!
    );
    return {
      planet,
      referencePeriod,
      residualPercent:
        ((planet.pl_orbper! - referencePeriod) / referencePeriod) * 100
    };
  });
  const sortedAbsoluteResiduals = residualPoints
    .map(point => Math.abs(point.residualPercent))
    .sort((a, b) => a - b);
  const residualOutlierCutoff = sortedAbsoluteResiduals.length > 0
    ? getQuantile(sortedAbsoluteResiduals, 0.999)
    : 0;
  const residualOutlierCount = residualPoints.filter(
    point => Math.abs(point.residualPercent) > residualOutlierCutoff
  ).length;
  const visibleResidualPoints = showResidualOutliers
    ? residualPoints
    : residualPoints.filter(
        point => Math.abs(point.residualPercent) <= residualOutlierCutoff
      );

  const keplerReference = useMemo(() => {
    if (visibleResidualPoints.length === 0) return [];

    const axes = visibleResidualPoints.map(point => point.planet.pl_orbsmax!);
    const minAxis = Math.min(...axes);
    const maxAxis = Math.max(...axes);

    return Array.from({ length: 100 }, (_, i) => {
      const fraction = i / 99;

      const a = 10 ** (
        Math.log10(minAxis) +
        fraction * (Math.log10(maxAxis) - Math.log10(minAxis))
      );

      return { a };
    });
  }, [visibleResidualPoints]);

  const discoveryTimeline = useMemo(() => {
    const counts: Record<number, Record<string, number>> = {};

    filteredPlanets.forEach(planet => {
      if (planet.disc_year == null) return;

      const year = planet.disc_year;
      const discoveryMethod = planet.discoverymethod;

      if (!counts[year]) counts[year] = {};
      if (!counts[year][discoveryMethod]) {
        counts[year][discoveryMethod] = 0;
      }

      counts[year][discoveryMethod] += 1;
    });

    const years = Object.keys(counts)
      .map(Number)
      .sort((a, b) => a - b);

    return {
      years,
      methods: allDiscoveryMethods,
      counts
    };
  }, [filteredPlanets, allDiscoveryMethods]);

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

    if (minLog === maxLog) {
      return {
        centers: [10 ** minLog],
        widths: [10 ** minLog * 0.1],
        counts: [radii.length],
        total: radii.length
      };
    }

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

  // Active planet filters choose qualifying systems; the plot can still show
  // every planet in each qualifying system.
  const systemHosts = useMemo(() => {
    const counts: Record<string, number> = {};
    planets.forEach(p => {
      if (p.pl_orbsmax == null || p.pl_orbsmax <= 0) return;
      counts[p.hostname] = (counts[p.hostname] || 0) + 1;
    });

    const hasPlanetFilters = earthLikeOnly;
    const matchingHosts = new Set(
      (hasPlanetFilters ? filteredPlanets : planets)
        .filter(p => p.pl_orbsmax != null && p.pl_orbsmax > 0)
        .map(p => p.hostname)
    );

    return Object.entries(counts)
      .filter(([hostname, count]) =>
        hasPlanetFilters
          ? matchingHosts.has(hostname)
          : count >= 2
      )
      .map(([hostname, count]) => ({ hostname, count }))
      .sort((a, b) => b.count - a.count);
  }, [planets, filteredPlanets, earthLikeOnly, hzFilter]);

  // Keep the selected exoplanet system valid when filters change.
  useEffect(() => {
    if (systemHosts.length === 0) {
      setSelectedHost("");
      return;
    }

    const hostNames = systemHosts.map(s => s.hostname);
    const nextA = hostNames.includes(selectedHost)
      ? selectedHost
      : hostNames[0];

    if (nextA !== selectedHost) setSelectedHost(nextA);
  }, [systemHosts, selectedHost]);

  // Innermost known orbit in each full catalogue system.
  // This baseline remains fixed when a discovery-method filter is applied.
  const innermostAxes = useMemo(() => {
    const axes: Record<string, number> = {};

    planets.forEach(p => {
      if (p.pl_orbsmax == null || p.pl_orbsmax <= 0) return;

      const previous = axes[p.hostname];

      axes[p.hostname] = previous == null
        ? p.pl_orbsmax
        : Math.min(previous, p.pl_orbsmax);
    });

    return axes;
  }, [planets]);

  // Full systems are used for finding true adjacent pairs.
  const systemAFullPlanets = useMemo(
    () => planets
      .filter(p =>
        p.hostname === selectedHost &&
        p.pl_orbsmax != null &&
        p.pl_orbsmax > 0
      )
      .sort((a, b) => a.pl_orbsmax! - b.pl_orbsmax!),
    [planets, selectedHost]
  );

  const systemBFullPlanets = solarSystemPlanets;

  // Visible system planets respect the global discovery-method dropdown.
  const systemAPlanets = useMemo(
    () => methodFilteredPlanets
      .filter(p =>
        p.hostname === selectedHost &&
        p.pl_orbsmax != null &&
        p.pl_orbsmax > 0
      )
      .sort((a, b) => a.pl_orbsmax! - b.pl_orbsmax!),
    [methodFilteredPlanets, selectedHost]
  );

  const systemBPlanets = solarSystemPlanets;

  const systemAMetrics = useMemo(
    () => calculateSystemMetrics(systemAFullPlanets, systemAPlanets),
    [systemAFullPlanets, systemAPlanets]
  );

  const systemBMetrics = useMemo(
    () => calculateSystemMetrics(systemBFullPlanets, systemBPlanets),
    [systemBFullPlanets, systemBPlanets]
  );

  // Use one shared horizontal range for both architecture plots.
  const relativeDistancesA = systemAPlanets.map(
    p => p.pl_orbsmax! / (innermostAxes[selectedHost] ?? p.pl_orbsmax!)
  );

  const relativeDistancesB = systemBPlanets.map(
    p => p.pl_orbsmax! / solarSystemPlanets[0].pl_orbsmax!
  );

  const systemRelativeMax = Math.max(
    1,
    ...relativeDistancesA,
    ...relativeDistancesB
  );

  const sharedRadiusRange = getPlanetRadiusRange([
    ...systemAPlanets,
    ...systemBPlanets
  ]);

  const orbitalDistances = [
    ...systemAFullPlanets.map(p => p.pl_orbsmax!),
    ...systemBFullPlanets.map(p => p.pl_orbsmax!)
  ];
  const absoluteSystemAxisRange: [number, number] =
    orbitalDistances.length > 0
      ? [
          Math.log10(Math.min(...orbitalDistances) * 0.8),
          Math.log10(Math.max(...orbitalDistances) * 1.12)
        ]
      : [0, Math.log10(1.2)];
  const relativeSystemAxisRange: [number, number] = [
    0,
    Math.log10(Math.max(1.2, systemRelativeMax * 1.12))
  ];
  const systemAxisRange = absoluteSystemScale
    ? absoluteSystemAxisRange
    : relativeSystemAxisRange;

  const systems = useMemo(
    () => new Set(planets.map(p => p.hostname)).size,
    [planets]
  );
  const statistics = [
    ["CONFIRMED PLANETS", planets.length],
    ["HOST STARS", systems],
    ["MASS–RADIUS DATA", chartPlanets.length],
    ["DISCOVERY METHODS", methods.length - 1]
  ];

  const systemLocations = useMemo(() => {
    const planetsByHost = new Map<string, Planet[]>();
    planets.forEach(planet => {
      const hostPlanets = planetsByHost.get(planet.hostname) ?? [];
      hostPlanets.push(planet);
      planetsByHost.set(planet.hostname, hostPlanets);
    });

    return Array.from(planetsByHost.entries()).flatMap(
      ([hostname, hostPlanets]) => {
        const location = hostPlanets.find(
          planet =>
            planet.ra != null &&
            Number.isFinite(planet.ra) &&
            planet.dec != null &&
            Number.isFinite(planet.dec) &&
            planet.sy_dist != null &&
            Number.isFinite(planet.sy_dist) &&
            planet.sy_dist > 0
        );

        if (
          location == null ||
          location.ra == null ||
          location.dec == null ||
          location.sy_dist == null
        ) {
          return [];
        }

        return [
          getSystemLocation(
            hostname,
            location.ra,
            location.dec,
            location.sy_dist,
            hostPlanets.length
          )
        ];
      }
    );
  }, [planets]);

  const mappedSystems = systemLocations.filter(
    system => system.distance <= mapDistanceLimit
  );

  const selectPopulationPlanet = (
    planet: Planet,
    chart: "mass" | "orbital"
  ) => {
    setSelectedPlanet(planet);
    setActiveChart(chart);

    // Also show the selected planet's system in System A when possible.
    if (systemHosts.some(s => s.hostname === planet.hostname)) {
      setSelectedHost(planet.hostname);
    }
  };

  const selectSystemPlanet = (planet: Planet) => {
    setSelectedPlanet(planet);
    setActiveChart("system");
  };

  if (loading) {
    return <main className="status">Loading exoplanet catalogue...</main>;
  }

  if (error) {
    return <main className="status error">Error: {error}</main>;
  }

  return (
    <main className="dashboard">
      <header className="topbar">
        <div>
          <div className="eyebrow">
            NASA EXOPLANET ARCHIVE · DATA EXPLORATION
          </div>
          <h1>Exoplanet Explorer</h1>
          <p className="subtitle">
            Exploring the properties and diversity of confirmed planets beyond our Solar System.
          </p>
        </div>

        <div className="catalogue-label">
          <span className="status-dot" />
          Catalogue snapshot · December 2026
        </div>
      </header>

      <nav className="view-nav" aria-label="Main navigation">
        {([
          ["explore", "Explore"],
          ["compare", "Compare systems"],
          ["map", "Nearby systems"]
        ] as const).map(([page, label]) => (
          <button
            key={page}
            type="button"
            className={activePage === page ? "view-nav-button active" : "view-nav-button"}
            aria-current={activePage === page ? "page" : undefined}
            onClick={() => setActivePage(page)}
          >
            {label}
          </button>
        ))}
      </nav>

      <section className="stats">
        {statistics.map(([label, value]) => (
          <div className="stat-card" key={label}>
            <span className="stat-label">{label}</span>
            <strong>{value.toLocaleString()}</strong>
          </div>
        ))}
      </section>

      <section className="content-grid">
        <div className="chart-stack">
          {activePage === "explore" && (
            <>

          <section className="chart-card earth-like-panel">
            <div className="card-heading">
              <div>
                <div className="eyebrow">EARTH-LIKE EXPLORATION</div>
                <h2>Find Earth-like candidates</h2>
                <p>
                  Narrow the charts to planets with an Earth-sized radius and
                  a temperate estimated equilibrium temperature.
                </p>
              </div>
              <label className="candidate-toggle">
                <input
                  type="checkbox"
                  checked={earthLikeOnly}
                  onChange={event => setEarthLikeOnly(event.target.checked)}
                />
                <span>Show candidates only</span>
              </label>
            </div>

            <div className="candidate-ranges">
              <label>
                <span>Radius min (Earth radii)</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={earthLikeRanges.minRadius}
                  onChange={event =>
                    setEarthLikeRanges(ranges => ({
                      ...ranges,
                      minRadius: Number(event.target.value)
                    }))
                  }
                />
              </label>
              <label>
                <span>Radius max (Earth radii)</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={earthLikeRanges.maxRadius}
                  onChange={event =>
                    setEarthLikeRanges(ranges => ({
                      ...ranges,
                      maxRadius: Number(event.target.value)
                    }))
                  }
                />
              </label>
              <label>
                <span>Estimated temperature min (K)</span>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={earthLikeRanges.minTemperature}
                  onChange={event =>
                    setEarthLikeRanges(ranges => ({
                      ...ranges,
                      minTemperature: Number(event.target.value)
                    }))
                  }
                />
              </label>
              <label>
                <span>Estimated temperature max (K)</span>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={earthLikeRanges.maxTemperature}
                  onChange={event =>
                    setEarthLikeRanges(ranges => ({
                      ...ranges,
                      maxTemperature: Number(event.target.value)
                    }))
                  }
                />
              </label>
              <button
                className="candidate-reset"
                type="button"
                onClick={() => setEarthLikeRanges({
                  minRadius: 0.5,
                  maxRadius: 1.5,
                  minTemperature: 200,
                  maxTemperature: 320
                })}
              >
                Reset recommended ranges
              </button>
              <label>
                <span>Habitable-zone screening</span>
                <select
                  value={hzFilter}
                  onChange={event =>
                    setHzFilter(
                      event.target.value as
                        | "All"
                        | "Conservative"
                        | "Optimistic"
                        | "Outside"
                        | "Unknown"
                    )
                  }
                >
                  <option value="All">All planets</option>
                  <option value="Conservative">Conservative HZ</option>
                  <option value="Optimistic">Optimistic HZ (includes conservative)</option>
                  <option value="Outside">Outside HZ</option>
                  <option value="Unknown">Unknown HZ</option>
                </select>
              </label>
            </div>

            {!earthLikeRangesValid && (
              <p className="candidate-range-error" role="alert">
                Each minimum must be less than or equal to its maximum.
              </p>
            )}

            <div className="chart-footer candidate-note">
              <strong>{fullyFilteredPlanets.length.toLocaleString()}</strong> planets
              remain after all filters.
            </div>
          </section>

          {/* Mass vs. radius chart */}
          <div className="chart-detail-row">
            <div className="chart-card">
              <div className="card-heading">
                <div>
                  <div className="eyebrow">PLANETARY PROPERTIES</div>
                  <h2>Mass vs. radius</h2>
                  <p>
                    Comparing planet sizes and masses. Colours represent discovery methods.
                    Click legend entries to show or hide methods.
                  </p>
                </div>

                <label className="filter">
                  <span>Discovery method</span>
                  <select
                    value={method}
                    onChange={e => setMethod(e.target.value)}
                  >
                    {methods.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </label>
              </div>

              <Plot
                data={chartMethods.flatMap((discoveryMethod, index) => {
                  const group = chartPlanets.filter(
                    p => p.discoverymethod === discoveryMethod
                  );
                  const color = getDiscoveryMethodColor(discoveryMethod, index);

                  return [{
                    uid: `${discoveryMethod}-points`,
                    legendgroup: discoveryMethod,
                    showlegend: false,
                    x: group.map(p => p.pl_rade),
                    y: group.map(p => p.pl_bmasse),
                    text: group.map(p => p.pl_name),
                    customdata: group.map(p => [
                      p.hostname,
                      p.discoverymethod,
                      p.disc_year,
                      p.pl_bmassprov,
                      p.pl_rade_source,
                      p.pl_bmasse_source
                    ]),
                    type: "scatter" as const,
                    mode: "markers" as const,
                    name: discoveryMethod,
                    marker: {
                      symbol: group.map(getMassRadiusMarker),
                      size: group.map(p =>
                        selectedPlanet?.pl_name === p.pl_name ? 12 : 7
                      ),
                      color,
                      opacity: 0.72,
                      line: {
                        width: group.map(p =>
                          selectedPlanet?.pl_name === p.pl_name ? 3 : 0.5
                        ),
                        color: group.map(p =>
                          selectedPlanet?.pl_name === p.pl_name
                            ? "#e76f51"
                            : "#ffffff"
                        )
                      }
                    },
                    hovertemplate:
                      "<b>%{text}</b><br>" +
                      "Radius: %{x:.2f} Earth radii<br>" +
                      "Mass: %{y:.2f} Earth masses<br>" +
                      "Host: %{customdata[0]}<br>" +
                      "Method: %{customdata[1]}<br>" +
                      "Year: %{customdata[2]}<br>" +
                      "Mass provenance: %{customdata[3]}<br>" +
                      "Radius reference: %{customdata[4]}<br>" +
                      "Mass reference: %{customdata[5]}<extra></extra>"
                  }, {
                    uid: `${discoveryMethod}-legend`,
                    legendgroup: discoveryMethod,
                    x: [null],
                    y: [null],
                    type: "scatter" as const,
                    mode: "markers" as const,
                    name: discoveryMethod,
                    showlegend: true,
                    hoverinfo: "skip" as const,
                    marker: {
                      symbol: "circle" as const,
                      size: 7,
                      color,
                      opacity: 0.72
                    }
                  }];
                })}
                layout={{
                  ...plotLayoutDefaults,
                  uirevision: `mass-radius-${method}`,
                  margin: { l: 90, r: 25, t: 20, b: 145 },
                  xaxis: {
                    title: {
                      text: "Planet radius (Earth radii)",
                      standoff: 20,
                      font: { color: chartTheme.title }
                    },
                    ...axisDefaults,
                    type: "log",
                  },
                  yaxis: {
                    title: {
                      text: "Planet mass (Earth masses)",
                      standoff: 20,
                      font: { color: chartTheme.title }
                    },
                    ...axisDefaults,
                    type: "log",
                  },
                  hoverlabel: plotHoverLabel,
                  showlegend: true,
                  legend: {
                    orientation: "h",
                    y: -0.28,
                    x: 0,
                    xanchor: "left",
                    yanchor: "top",
                    font: { color: chartTheme.text, size: 10 },
                    itemclick: "toggle",
                    itemdoubleclick: "toggleothers",
                    groupclick: "togglegroup"
                  }
                }}
                config={plotConfig}
                useResizeHandler
                style={{ width: "100%", height: "570px" }}
                onClick={event => {
                  const name = String(event.points[0]?.text ?? "");
                  const planet = chartPlanets.find(p => p.pl_name === name);
                  if (planet) selectPopulationPlanet(planet, "mass");
                }}
              />

              <div className="chart-footer">
                Showing {chartPlanets.length.toLocaleString()} planets with both mass and radius values.
                <div className="marker-key" aria-label="Planet marker shape key">
                  <span><i className="marker-symbol marker-circle" />Literature-referenced</span>
                  <span><i className="marker-symbol marker-triangle" />Radius calculated</span>
                  <span><i className="marker-symbol marker-diamond" />Mass calculated</span>
                  <span><i className="marker-symbol marker-square" />Both calculated</span>
                  <span><i className="marker-symbol marker-open-circle" />Reference unavailable</span>
                </div>
                Hover or select a point for details.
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
                  <h2>Orbital period residuals</h2>
                  <p>
                    Difference from the period predicted using each host star's
                    catalogue mass, shown as a percentage of the predicted period.
                  </p>
                </div>
                <label className="candidate-toggle">
                  <input
                    type="checkbox"
                    checked={showResidualOutliers}
                    onChange={event =>
                      setShowResidualOutliers(event.target.checked)
                    }
                  />
                  <span>
                    Show outliers ({residualOutlierCount.toLocaleString()})
                  </span>
                </label>
              </div>

              <Plot
                data={[
                  ...orbitalMethods.map((discoveryMethod, index) => {
                    const points = visibleResidualPoints.filter(
                      point =>
                        point.planet.discoverymethod === discoveryMethod
                    );

                    return {
                      uid: discoveryMethod,
                      x: points.map(point => point.planet.pl_orbsmax),
                      y: points.map(point => point.residualPercent),
                      text: points.map(point => point.planet.pl_name),
                      customdata: points.map(point => [
                        point.planet.hostname,
                        point.planet.discoverymethod,
                        point.planet.pl_orbper,
                        point.referencePeriod,
                        point.planet.st_mass
                      ]),
                      type: "scatter" as const,
                      mode: "markers" as const,
                      name: discoveryMethod,
                      marker: {
                        size: points.map(point =>
                          selectedPlanet?.pl_name === point.planet.pl_name
                            ? 12
                            : 7
                        ),
                        color: getDiscoveryMethodColor(discoveryMethod, index),
                        opacity: 0.72,
                        line: {
                          width: points.map(point =>
                            selectedPlanet?.pl_name === point.planet.pl_name
                              ? 3
                              : 0.5
                          ),
                          color: points.map(point =>
                            selectedPlanet?.pl_name === point.planet.pl_name
                              ? "#e76f51"
                              : "#ffffff"
                          )
                        }
                      },
                      hovertemplate:
                        "<b>%{text}</b><br>" +
                        "Semi-major axis: %{x:.4f} AU<br>" +
                        "Orbital period: %{customdata[2]:.2f} days<br>" +
                        "Host-mass reference: %{customdata[3]:.2f} days<br>" +
                        "Host-star mass: %{customdata[4]:.3f} solar masses<br>" +
                        "Residual: %{y:.1f}%<br>" +
                        "Host: %{customdata[0]}<br>" +
                        "Method: %{customdata[1]}<extra></extra>"
                    };
                  }),

                  {
                    x: keplerReference.map(p => p.a),
                    y: keplerReference.map(() => 0),
                    type: "scatter" as const,
                    mode: "lines" as const,
                    name: "Host-mass reference (0%)",
                    line: {
                      color: "#64748b",
                      width: 2,
                      dash: "dash" as const
                    },
                    hovertemplate:
                      "No deviation from host-mass Kepler reference<br>" +
                      "Semi-major axis: %{x:.3f} AU<br>" +
                      "Residual: 0%<extra></extra>"
                  }
                ]}
                layout={{
                  ...plotLayoutDefaults,
                  uirevision: `orbital-${method}`,
                  margin: { l: 90, r: 25, t: 20, b: 150 },
                  xaxis: {
                    title: {
                      text: "Semi-major axis (AU)",
                      standoff: 20,
                      font: { color: chartTheme.title }
                    },
                    ...axisDefaults,
                    type: "log",
                  },
                  yaxis: {
                    title: {
                      text: "Period residual from host-mass Kepler reference (%)",
                      standoff: 20,
                      font: { color: chartTheme.title }
                    },
                    ...axisDefaults,
                    zeroline: true,
                    zerolinecolor: chartTheme.axis,
                    zerolinewidth: 2,
                    ticksuffix: "%"
                  },
                  hoverlabel: plotHoverLabel,
                  showlegend: true,
                  legend: {
                    orientation: "h",
                    y: -0.30,
                    x: 0,
                    xanchor: "left",
                    yanchor: "top",
                    font: { color: chartTheme.text, size: 10 },
                    itemclick: "toggle",
                    itemdoubleclick: "toggleothers"
                  }
                }}
                config={plotConfig}
                useResizeHandler
                style={{ width: "100%", height: "500px" }}
                onClick={event => {
                  const name = String(event.points[0]?.text ?? "");
                  const planet = residualPlanets.find(p => p.pl_name === name);
                  if (planet) selectPopulationPlanet(planet, "orbital");
                }}
              />

              <div className="chart-footer">
                Showing {visibleResidualPoints.length.toLocaleString()} of{" "}
                {residualPlanets.length.toLocaleString()} planets with
                orbital measurements and a valid host-star mass.{" "}
                {!showResidualOutliers && residualOutlierCount > 0
                  ? `${residualOutlierCount.toLocaleString()} of the most extreme residuals hidden (top 0.1% by absolute value). `
                  : ""}
                {orbitalPlanets.length - residualPlanets.length > 0
                  ? `${(orbitalPlanets.length - residualPlanets.length).toLocaleString()} planets are omitted because host-star mass is unavailable or invalid. `
                  : ""}
                Positive residuals have longer periods than predicted using the
                host-star mass; negative residuals have shorter periods. Some
                catalogue semi-major axes may themselves be inferred using
                Kepler's law, so this is not always an independent test.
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
                <p>
                  Annual number of confirmed planets, grouped by discovery method.
                </p>
              </div>
            </div>

            <Plot
              data={discoveryTimeline.methods.flatMap((discoveryMethod, index) => {
                const color = getDiscoveryMethodColor(discoveryMethod, index);

                return [{
                  uid: `${discoveryMethod}-timeline-bars`,
                  x: discoveryTimeline.years,
                  y: discoveryTimeline.years.map(
                    year => discoveryTimeline.counts[year]?.[discoveryMethod] ?? 0
                  ),
                  name: discoveryMethod,
                  legendgroup: discoveryMethod,
                  showlegend: false,
                  type: "bar" as const,
                  marker: { color },
                  hovertemplate:
                    "Year: %{x}<br>" +
                    "Planets: %{y}<br>" +
                    `Method: ${discoveryMethod}<extra></extra>`
                }, {
                  uid: `${discoveryMethod}-timeline-legend`,
                  x: [null],
                  y: [null],
                  name: discoveryMethod,
                  legendgroup: discoveryMethod,
                  showlegend: true,
                  type: "scatter" as const,
                  mode: "markers" as const,
                  hoverinfo: "skip" as const,
                  marker: {
                    symbol: "circle" as const,
                    size: 8,
                    color
                  }
                }];
              })}
              layout={{
                ...plotLayoutDefaults,
                barmode: "stack",
                uirevision: "discovery-timeline",
                margin: { l: 90, r: 25, t: 20, b: 150 },
                xaxis: {
                  title: {
                    text: "Discovery year",
                    standoff: 20,
                    font: { color: chartTheme.title }
                  },
                  ...axisDefaults,
                  dtick: 1,
                },
                yaxis: {
                  title: {
                    text: "Number of confirmed planets",
                    standoff: 20,
                    font: { color: chartTheme.title }
                  },
                  ...axisDefaults
                },
                legend: {
                  orientation: "h",
                  y: -0.32,
                  x: 0,
                  xanchor: "left",
                  yanchor: "top",
                  font: { color: chartTheme.text, size: 10 },
                  itemclick: "toggle",
                  itemdoubleclick: "toggleothers",
                  groupclick: "togglegroup"
                },
                hoverlabel: plotHoverLabel
              }}
              config={plotConfig}
              useResizeHandler
              style={{ width: "100%", height: "480px" }}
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
                <p>
                  How frequently different planet sizes occur in the confirmed catalogue.
                </p>
              </div>
            </div>

            <Plot
              data={[{
                x: radiusDistribution.centers,
                y: radiusDistribution.counts,
                width: radiusDistribution.widths,
                type: "bar",
                marker: {
                  color: chartTheme.blue,
                  line: { color: chartTheme.blueLight, width: 0.5 }
                },
                hovertemplate:
                  "Radius: %{x:.2f} Earth radii<br>" +
                  "Planets: %{y}<extra></extra>"
              }]}
              layout={{
                ...plotLayoutDefaults,
                margin: { l: 90, r: 25, t: 20, b: 90 },
                xaxis: {
                  title: {
                    text: "Planet radius (Earth radii)",
                    standoff: 20,
                    font: { color: chartTheme.title }
                  },
                  ...axisDefaults,
                  type: "log",
                },
                yaxis: {
                  title: {
                    text: "Number of planets",
                    standoff: 20,
                    font: { color: chartTheme.title }
                  },
                  ...axisDefaults
                },
                hoverlabel: plotHoverLabel,
                showlegend: false
              }}
              config={plotConfig}
              useResizeHandler
              style={{ width: "100%", height: "430px" }}
            />

            <div className="chart-footer">
              Showing {radiusDistribution.total.toLocaleString()} planets with available radius measurements.
            </div>
          </div>
            </>
          )}

          {/* Compare two planetary systems */}
          {activePage === "compare" && (
            <>
          <section className="chart-card page-intro">
            <div className="eyebrow">PLANETARY SYSTEMS</div>
            <h2>Compare system architectures</h2>
            <p>
              Explore and compare orbital layouts, planet sizes, and spacing
              across two planetary systems.
            </p>
          </section>
          <div className="chart-detail-row">
            <div className="chart-card">
              <div className="card-heading">
                <div>
                  <div className="eyebrow">PLANETARY SYSTEMS</div>
                  <h2>Compare planetary system architectures</h2>
                  <p>
                    Compare orbital arrangements, planetary sizes and orbital spacing
                    between a selected exoplanet system and our Solar System.
                    When Earth-like or HZ filters are active, the first selector
                    lists systems with at least one matching planet; the plot still
                    shows the other planets in that system that match the discovery-method filter.
                  </p>
                </div>
              </div>

              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  color: chartTheme.text,
                  fontSize: "12px",
                  marginTop: "4px"
                }}
              >
                <input
                  type="checkbox"
                  checked={absoluteSystemScale}
                  onChange={event =>
                    setAbsoluteSystemScale(event.target.checked)
                  }
                />
                <span>Use the same orbital-distance scale for both systems (AU)</span>
              </label>

              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  color: chartTheme.text,
                  fontSize: "12px",
                  marginTop: "8px"
                }}
              >
                <input
                  type="checkbox"
                  checked={normalizePlanetMarkers}
                  onChange={event => {
                    setNormalizePlanetMarkers(event.target.checked);
                    setMarkerScaleRevision(revision => revision + 1);
                  }}
                />
                <span>Scale marker sizes independently within each system (0 to max)</span>
              </label>

              <div className="hz-band-key">
                <div className="hz-band-items">
                  <span>
                    <i className="hz-band-swatch optimistic" />
                    Optimistic HZ — wider range
                  </span>
                  <span>
                    <i className="hz-band-swatch conservative" />
                    Conservative HZ — narrower range
                  </span>
                </div>
                <p>
                  These shaded orbital ranges are model estimates where surface
                  liquid water may be possible under suitable conditions; they do
                  not mean a planet is habitable.
                </p>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: "18px",
                  marginTop: "20px"
                }}
              >
                {/* System A */}
                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    minWidth: 0
                  }}
                >
                  <div className="eyebrow">SYSTEM A</div>

                  <label className="filter" style={{ marginBottom: "8px" }}>
                    <span>Select first host star</span>
                    <select
                      value={selectedHost}
                      disabled={systemHosts.length === 0}
                      onChange={e => setSelectedHost(e.target.value)}
                    >
                      {systemHosts.map(system => (
                        <option
                          key={system.hostname}
                          value={system.hostname}
                        >
                          {system.hostname} ({system.count} planets with orbital distances)
                        </option>
                      ))}
                    </select>
                  </label>

                  <SystemArchitecturePlot
                    key={`${selectedHost}-${absoluteSystemScale ? "au" : "relative"}`}
                    host={selectedHost}
                    systemPlanets={systemAPlanets}
                    innermostAxis={innermostAxes[selectedHost]}
                    axisRange={systemAxisRange}
                    absoluteScale={absoluteSystemScale}
                    sharedRadiusRange={sharedRadiusRange}
                    normalizeMarkerSizes={normalizePlanetMarkers}
                    markerScaleRevision={markerScaleRevision}
                    allMethods={allDiscoveryMethods}
                    selectedPlanet={selectedPlanet}
                    onSelect={selectSystemPlanet}
                  />

                  <SystemMetricPanel
                    host={selectedHost}
                    metrics={systemAMetrics}
                    accent="#2878B5"
                  />
                </div>

                {/* System B */}
                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    minWidth: 0
                  }}
                >
                  <div className="eyebrow">SYSTEM B · REFERENCE</div>
                  <h3 className="reference-system-title">Solar System</h3>
                  <p className="reference-system-note">
                    The Sun and its eight planets, using rounded reference values
                    independent of the exoplanet catalogue filters.
                  </p>

                  <SystemArchitecturePlot
                    key={`solar-system-${absoluteSystemScale ? "au" : "relative"}`}
                    host="Solar System"
                    systemPlanets={systemBPlanets}
                    innermostAxis={solarSystemPlanets[0].pl_orbsmax ?? undefined}
                    axisRange={systemAxisRange}
                    absoluteScale={absoluteSystemScale}
                    sharedRadiusRange={sharedRadiusRange}
                    normalizeMarkerSizes={normalizePlanetMarkers}
                    markerScaleRevision={markerScaleRevision}
                    allMethods={allDiscoveryMethods}
                    selectedPlanet={selectedPlanet}
                    onSelect={selectSystemPlanet}
                  />

                  <SystemMetricPanel
                    host="Solar System"
                    metrics={systemBMetrics}
                    accent="#166534"
                  />
                </div>
              </div>

              {/* Adjacent orbital period ratios */}
              <div style={{ marginTop: "28px" }}>
                <div className="card-heading">
                  <div>
                    <div className="eyebrow">ORBITAL SPACING</div>
                    <h2>Adjacent orbital period ratios</h2>
                    <p>
                      Ratio of the outer planet's orbital period to the inner
                      planet's orbital period for each adjacent pair.
                    </p>
                  </div>
                </div>

                {systemAMetrics.periodRatios.length > 0 ||
                systemBMetrics.periodRatios.length > 0 ? (
                  <Plot
                    data={[
                      {
                        x: systemAMetrics.periodRatios.map(p => p.pairLabel),
                        y: systemAMetrics.periodRatios.map(p => p.ratio),
                        customdata: systemAMetrics.periodRatios.map(p => [
                          p.innerName,
                          p.outerName,
                          p.innerPeriod,
                          p.outerPeriod
                        ]),
                        type: "bar" as const,
                        name: selectedHost || "System A",
                        marker: { color: "#2878B5" },
                        hovertemplate:
                          "<b>%{customdata[0]}</b> → <b>%{customdata[1]}</b><br>" +
                          "Inner period: %{customdata[2]:.3f} days<br>" +
                          "Outer period: %{customdata[3]:.3f} days<br>" +
                          "Period ratio: %{y:.3f}<extra></extra>"
                      },
                      {
                        x: systemBMetrics.periodRatios.map(p => p.pairLabel),
                        y: systemBMetrics.periodRatios.map(p => p.ratio),
                        customdata: systemBMetrics.periodRatios.map(p => [
                          p.innerName,
                          p.outerName,
                          p.innerPeriod,
                          p.outerPeriod
                        ]),
                        type: "bar" as const,
                        name: "Solar System",
                        marker: { color: "#166534" },
                        hovertemplate:
                          "<b>%{customdata[0]}</b> → <b>%{customdata[1]}</b><br>" +
                          "Inner period: %{customdata[2]:.3f} days<br>" +
                          "Outer period: %{customdata[3]:.3f} days<br>" +
                          "Period ratio: %{y:.3f}<extra></extra>"
                      }
                    ]}
                    layout={{
                      ...plotLayoutDefaults,
                      barmode: "group",
                      margin: { l: 85, r: 25, t: 20, b: 100 },
                      xaxis: {
                        title: {
                          text: "Adjacent planet pair (ordered by orbital distance)",
                          standoff: 15,
                          font: { color: chartTheme.title }
                        },
                        ...axisDefaults
                      },
                      yaxis: {
                        title: {
                          text: "Outer / inner orbital period",
                          standoff: 15,
                          font: { color: chartTheme.title }
                        },
                        ...axisDefaults
                      },
                      legend: {
                        orientation: "h",
                        y: -0.25,
                        x: 0,
                        font: { color: chartTheme.text }
                      },
                      hoverlabel: plotHoverLabel
                    }}
                    config={plotConfig}
                    useResizeHandler
                    style={{ width: "100%", height: "380px" }}
                  />
                ) : (
                  <div className="empty-detail" style={{ minHeight: "140px" }}>
                    No adjacent planet pairs with available orbital periods
                    for the currently selected systems and discovery-method filter.
                  </div>
                )}
              </div>

              <div className="chart-footer">
                <strong>How to interpret these comparisons:</strong>{" "}
                Lower period ratios indicate closer orbital spacing. Relative
                extent compares the outermost and innermost orbits; it does not
                indicate stability. Green bands show optimistic and conservative
                habitable zones, but do not measure habitability or liquid water.
                Planet pairs need known periods and matching discovery-method
                filters. Marker size uses 6–38 px by default; independent scaling
                uses each system's own maximum. Zooming rescales the visible plot.
              </div>
            </div>

            {activeChart === "system" && (
              <PlanetDetails planet={selectedPlanet} />
            )}
          </div>
            </>
          )}

          {activePage === "map" && (
            <section className="chart-card map-card">
              <div className="card-heading">
                <div>
                  <div className="eyebrow">LOCAL STELLAR NEIGHBOURHOOD</div>
                  <h2>Nearby confirmed exoplanet systems</h2>
                  <p>
                    Host-star positions relative to the Sun, using catalogue
                    sky coordinates and distances.
                  </p>
                </div>
              </div>

              <div className="map-controls">
                <label htmlFor="map-distance-limit">
                  <span>Show systems within {mapDistanceLimit} parsecs</span>
                  <input
                    id="map-distance-limit"
                    type="range"
                    min="10"
                    max="1000"
                    step="10"
                    value={mapDistanceLimit}
                    onChange={event =>
                      setMapDistanceLimit(Number(event.target.value))
                    }
                  />
                </label>
                <strong>
                  {mappedSystems.length.toLocaleString()} mapped systems
                </strong>
              </div>

              {mappedSystems.length > 0 ? (
                <Plot
                  data={[
                    {
                      type: "scatter3d" as const,
                      mode: "markers" as const,
                      x: mappedSystems.map(system => system.x),
                      y: mappedSystems.map(system => system.y),
                      z: mappedSystems.map(system => system.z),
                      text: mappedSystems.map(system => system.hostname),
                      customdata: mappedSystems.map(system => [
                        system.distance,
                        system.planetCount
                      ]),
                      marker: {
                        size: mappedSystems.map(system =>
                          Math.min(16, 5 + Math.sqrt(system.planetCount) * 2)
                        ),
                        color: mappedSystems.map(system => system.planetCount),
                        colorscale: "Viridis",
                        showscale: true,
                        colorbar: {
                          title: { text: "Known planets" }
                        },
                        opacity: 0.85
                      },
                      hovertemplate:
                        "<b>%{text}</b><br>" +
                        "Distance: %{customdata[0]:.1f} pc<br>" +
                        "Known planets: %{customdata[1]}<br>" +
                        "X: %{x:.1f} pc<br>" +
                        "Y: %{y:.1f} pc<br>" +
                        "Z: %{z:.1f} pc<extra></extra>"
                    },
                    {
                      type: "scatter3d" as const,
                      mode: "markers" as const,
                      x: [0],
                      y: [0],
                      z: [0],
                      text: ["Sun"],
                      marker: {
                        size: 8,
                        color: "#f59e0b",
                        symbol: "diamond"
                      },
                      hovertemplate: "<b>Sun</b> (map origin)<extra></extra>"
                    }
                  ]}
                  layout={{
                    ...plotLayoutDefaults,
                    margin: { l: 0, r: 0, t: 10, b: 0 },
                    scene: {
                      aspectmode: "cube",
                      xaxis: {
                        title: { text: "X (pc)" },
                        range: [-mapDistanceLimit, mapDistanceLimit],
                        gridcolor: chartTheme.grid,
                        zerolinecolor: chartTheme.axis
                      },
                      yaxis: {
                        title: { text: "Y (pc)" },
                        range: [-mapDistanceLimit, mapDistanceLimit],
                        gridcolor: chartTheme.grid,
                        zerolinecolor: chartTheme.axis
                      },
                      zaxis: {
                        title: { text: "Z (pc)" },
                        range: [-mapDistanceLimit, mapDistanceLimit],
                        gridcolor: chartTheme.grid,
                        zerolinecolor: chartTheme.axis
                      }
                    },
                    showlegend: false
                  }}
                  config={plotConfig}
                  useResizeHandler
                  style={{ width: "100%", height: "560px" }}
                />
              ) : (
                <div className="empty-detail map-empty">
                  No systems with usable sky positions are within this distance.
                </div>
              )}

              <div className="chart-footer">
                Each point represents one host star. Coordinates are converted
                from right ascension, declination, and distance; the Sun is at
                the origin. Marker size and colour indicate the number of
                confirmed planets in the catalogue. This shows known systems,
                not the true distribution of planets: survey coverage and
                detection methods create substantial selection biases.
              </div>
            </section>
          )}

        </div>
      </section>

      <footer>
        Data source: NASA Exoplanet Archive · Planetary Systems Composite Parameters.
        Systems are grouped by catalogue host-star name.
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
        {value == null
          ? "Not available"
          : typeof value === "number"
            ? value.toLocaleString(undefined, {
                maximumFractionDigits: 3
              })
            : value}
        {value != null && unit ? ` ${unit}` : ""}
      </strong>
    </div>
  );
}

export default App;
