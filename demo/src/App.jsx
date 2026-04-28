import { Link, Routes, Route } from "react-router-dom";
import TrafficHub from "./components/TrafficHub";

const cityCards = [
  {
    name: "New York City",
    shortName: "New York",
    image: `${import.meta.env.BASE_URL}nyc-map.jpeg`,
    detailPath: "/new-york",
    kpis: [
      { label: "Coverage Score", value: "91", unit: "/100" },
      { label: "Avg Wait Time", value: "4.8", unit: " min" },
      { label: "Daily Ridership", value: "3.6", unit: " M" },
    ],
    summary:
      "Strong network coverage and high ridership, with relatively short average wait times.",
  },
  {
    name: "Los Angeles City",
    shortName: "Los Angeles",
    image: `${import.meta.env.BASE_URL}la-map.webp`,
    detailPath: "/los-angeles",
    kpis: [
      { label: "Coverage Score", value: "68", unit: "/100" },
      { label: "Avg Wait Time", value: "8.7", unit: " min" },
      { label: "Daily Ridership", value: "1.1", unit: " M" },
    ],
    summary:
      "Broader spatial spread but lower transit density, with longer waits and lower ridership.",
  },
  {
    name: "London City",
    shortName: "London",
    image: `${import.meta.env.BASE_URL}london-map.jpeg`,
    detailPath: "/london",
    kpis: [
      { label: "Coverage Score", value: "89", unit: "/100" },
      { label: "Avg Wait Time", value: "5.3", unit: " min" },
      { label: "Daily Ridership", value: "2.9", unit: " M" },
    ],
    summary:
      "Balanced system with strong central connectivity, high usage, and competitive service frequency.",
  },
];

function Header() {
  return (
    <header className="hero-header text-center">
      <h1 className="hero-title">TransitVis</h1>
      <p className="hero-subtitle mb-0">
        Explore differences between public transportation in large cities.
      </p>
    </header>
  );
}

function IntroPanel() {
  return (
    <section className="content-panel intro-panel mx-auto">
      <p className="intro-text">
        TransitVis is an interactive tool for exploring and comparing public
        transportation systems across cities like New York, London, and Los Angeles.
      </p>

      <p className="intro-text intro-centered">
        Observe real-world data to understand differences in efficiency,
        coverage, and ridership.
      </p>

      <p className="intro-text intro-centered mb-0">
        Click on the city maps to explore how each public transportation system varies.
      </p>
    </section>
  );
}

function KpiRow({ items }) {
  return (
    <div className="row g-2">
      {items.map((item) => (
        <div className="col-12" key={item.label}>
          <div className="kpi-box">
            <div className="kpi-label">{item.label}</div>
            <div className="kpi-value">
              {item.value}
              <span className="kpi-unit">{item.unit}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CityCard({ city }) {
  return (
    <div className="col-xl-4 col-md-6 mb-4">
      <div className="content-panel city-card-panel h-100 d-flex flex-column">
        <div className="city-card-title">
          {city.name} Map
          <br />
          <Link to={city.detailPath} className="page-link-text">
            Explore →
          </Link>
        </div>

        <Link to={city.detailPath} className="map-link-wrapper">
          <img
            src={city.image}
            alt={`${city.name} map`}
            className="city-map-image"
          />
        </Link>

        <h3 className="kpi-section-title">KPI Overview</h3>
        <KpiRow items={city.kpis} />

        <p className="city-summary-text mt-3 mb-0">{city.summary}</p>
      </div>
    </div>
  );
}

function ComparisonPanel() {
  return (
    <section className="comparison-section">
      <div className="row g-4">
        <div className="col-12">
          <div className="content-panel comparison-panel d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <h3 className="panel-heading mb-1">Sprint Prototype</h3>
              <p className="mb-0">
                Explore a post-event transit optimizer for Barclays Center with
                mock station loads, reachability rings, and commute comparisons.
              </p>
            </div>
            <Link to="/traffic-hub" className="btn btn-dark flex-shrink-0">
              Open Traffic Hub
            </Link>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="content-panel comparison-panel h-100">
            <h3 className="panel-heading">Cross-City Highlights</h3>

            <div className="metric-row">
              <span className="metric-name">Best Coverage</span>
              <span className="metric-value-text">New York City</span>
            </div>

            <div className="metric-row">
              <span className="metric-name">Shortest Wait Time</span>
              <span className="metric-value-text">New York City</span>
            </div>

            <div className="metric-row">
              <span className="metric-name">Highest Ridership</span>
              <span className="metric-value-text">New York City</span>
            </div>

            <div className="metric-row">
              <span className="metric-name">Most Balanced System</span>
              <span className="metric-value-text">London</span>
            </div>

            <div className="metric-row border-bottom-0 pb-0">
              <span className="metric-name">Largest Improvement Opportunity</span>
              <span className="metric-value-text">Los Angeles</span>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="content-panel comparison-panel h-100">
            <h3 className="panel-heading">Quick Insights</h3>
            <ul className="insight-list mb-0">
              <li>New York performs best on density, frequency, and ridership.</li>
              <li>London remains highly competitive across multiple categories.</li>
              <li>Los Angeles shows lower coverage and longer average waits.</li>
              <li>
                Side-by-side comparison makes network strengths and weaknesses easier to interpret.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function HomePage() {
  return (
    <div className="app-shell">
      <div className="container page-frame">
        <Header />
        <IntroPanel />

        <section className="mt-5">
          <div className="row justify-content-center">
            {cityCards.map((city) => (
              <CityCard key={city.shortName} city={city} />
            ))}
          </div>
        </section>

        <ComparisonPanel />
      </div>
    </div>
  );
}

function DetailPage({
  title,
  image,
  toggles = ["Network", "Ridership", "Coverage"],
  extraItems = ["Bus Lines, etc."],
}) {
  return (
    <div className="app-shell">
      <div className="container page-frame">
        <Header />

        <section className="content-panel detail-panel mx-auto">
          <div className="row g-4 align-items-start">
            <div className="col-lg-7">
              <h2 className="detail-title">{title} Map</h2>
              <img src={image} alt={`${title} map`} className="detail-map-image" />
            </div>

            <div className="col-lg-5">
              <div className="red-side-block">
                <div className="red-side-heading">Toggles / Legends</div>
                <ul className="red-bullet-list">
                  {toggles.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="red-side-block extra-block">
                <div className="red-side-heading">Extra Time</div>
                <ul className="red-bullet-list">
                  {extraItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <Link to="/" className="btn btn-outline-dark mt-2">
                ← Back to comparison page
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/traffic-hub" element={<TrafficHub />} />
      <Route
        path="/los-angeles"
        element={
          <DetailPage
            title="Los Angeles City"
            image={`${import.meta.env.BASE_URL}la-map.webp`}
            toggles={["Network", "Ridership", "Coverage"]}
            extraItems={["Bus Lines, etc."]}
          />
        }
      />
      <Route
        path="/new-york"
        element={
          <DetailPage
            title="New York City"
            image={`${import.meta.env.BASE_URL}nyc-map.jpeg`}
            toggles={["Network", "Ridership", "Coverage"]}
            extraItems={["Stations", "Accessibility overlays"]}
          />
        }
      />
      <Route
        path="/london"
        element={
          <DetailPage
            title="London City"
            image={`${import.meta.env.BASE_URL}london-map.jpeg`}
            toggles={["Network", "Ridership", "Coverage"]}
            extraItems={["Underground lines", "Bus routes"]}
          />
        }
      />
    </Routes>
  );
}
