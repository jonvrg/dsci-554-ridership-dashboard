import { Link, Routes, Route } from "react-router-dom";

const cityCards = [
  {
    name: "New York City",
    shortName: "New York",
    image: "/nyc-map.jpeg",
    kpiText: "KPIs Comparing NYC Transit",
    detailPath: "/new-york",
  },
  {
    name: "Los Angeles City",
    shortName: "Los Angeles",
    image: "/la-map.webp",
    kpiText: "KPIs Comparing LA Transit",
    detailPath: "/los-angeles",
  },
  {
    name: "London City",
    shortName: "London",
    image: "/london-map.jpeg",
    kpiText: "KPIs Comparing London Transit",
    detailPath: "/london",
  },
];

function Header() {
  return (
    <header className="hero-header text-center">
      <h1 className="hero-title">TransitVis</h1>
      <p className="hero-subtitle">
        Explore differences between public transportation in large cities.
      </p>
    </header>
  );
}

function IntroPanel() {
  return (
    <section className="content-panel intro-panel">
      <p className="intro-text">
        TransitVis is an interactive tool for exploring and comparing public
        transportation systems across cities like New York, London, and Los
        Angeles.
      </p>

      <p className="intro-text intro-centered">
        Observe real-world data to help users understand differences in
        efficiency, coverage, and ridership.
      </p>

      <p className="intro-text intro-centered">
        Click on the Web pages city maps to observe how each public transport
        varies.
      </p>
    </section>
  );
}

function CityCard({ city }) {
  return (
    <div className="col-lg-4 col-md-6 mb-4">
      <div className="content-panel city-card-panel h-100">
        <div className="city-card-title">
          {city.name} Map
          <br />
          <Link to={city.detailPath} className="page-link-text">
            (Page Link)
          </Link>
        </div>

        <Link to={city.detailPath} className="map-link-wrapper">
          <img
            src={city.image}
            alt={`${city.name} map`}
            className="city-map-image"
          />
        </Link>

        <div className="kpi-red-text">
          {city.kpiText.split(" ").slice(0, 2).join(" ")} <br />
          {city.kpiText.split(" ").slice(2).join(" ")}
        </div>
      </div>
    </div>
  );
}

function HomePage() {
  return (
    <div className="app-shell">
      <div className="page-frame">
        <Header />
        <IntroPanel />

        <section className="mt-5">
          <div className="row justify-content-center">
            {cityCards.map((city) => (
              <CityCard key={city.shortName} city={city} />
            ))}
          </div>
        </section>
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
      <div className="page-frame">
        <Header />

        <section className="content-panel detail-panel">
          <div className="detail-top-row">
            <div className="detail-left">
              <h2 className="detail-title">{title} Map</h2>

              <img src={image} alt={`${title} map`} className="detail-map-image" />
            </div>

            <div className="detail-right">
              <div className="red-side-block">
                <div className="red-side-heading">Toggles / Legends</div>
                <ul className="red-bullet-list">
                  {toggles.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="red-side-block extra-block">
                <div className="red-side-heading">Extra Time:</div>
                <ul className="red-bullet-list">
                  {extraItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <Link to="/" className="back-link">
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
      <Route
        path="/los-angeles"
        element={
          <DetailPage
            title="Los Angeles City"
            image="/la-map.webp"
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
            image="/nyc-map.jpeg"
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
            image="/london-map.jpeg"
            toggles={["Network", "Ridership", "Coverage"]}
            extraItems={["Underground lines", "Bus routes"]}
          />
        }
      />
    </Routes>
  );
}