# TransitVis Traffic Hub

**Traffic Hub** is an interactive 3D geospatial dashboard for exploring post-event transit conditions around major New York City venues. The application combines venue search, live service alerts, Mapbox walking isochrones, MTA subway data, ridership-informed crowd estimates, and comparative station analytics into a polished decision-support demo for event dispersal planning.

Users can search for an event venue, fly into a detailed 3D map view, inspect reachable subway stations, compare walk and wait times, and simulate how station crowding changes over the first two hours after an event ends.

## Screenshots

1. **Traffic Hub Main View**
   ![Traffic Hub Main View](./public/transitvis_mainpage.png)

2. **Venue Selection**
   ![Venue Selection](./public/transitvis_venue_selection.png)

3. **Isochrone Drilldown/Analysis**
   ![Isochrone Drilldown/Analysis](./public/transitvis_isochrone_analysis.png)

## Features

- **Interactive NYC Venue Search:** Custom dark-mode combobox for filtering and selecting venues from the local NYC venue database.
- **Mapbox 3D Base Map:** Dark Mapbox GL JS map with pitched camera, bearing control, and 3D building context.
- **Deck.gl Geospatial Layers:** Uses `GeoJsonLayer`, `ScatterplotLayer`, `ColumnLayer`, and `TextLayer` for layered transit visualization.
- **Mapbox Isochrone Routing:** Fetches real 5, 10, and 15-minute walking polygons around the selected venue.
- **3D Crowd Density Visualization:** Station markers extrude vertically with Deck.gl `ColumnLayer` based on dynamic crowd percentage.
- **Fastest Commute Highlight:** Automatically identifies the best nearby station by total walk + wait time and highlights it with a cyan halo and label.
- **Temporal Dispersal Simulation:** A 0-120 minute slider models post-event crowd decay and updates wait times, crowd percentages, map colors, and charts.
- **Comparative Analytics:** Recharts stacked bar charts compare walking time and wait time across nearby stations, with Top 5 / Top 10 / All station filtering.
- **Semantic Zoom:** Subway lines, stations, venue markers, and analysis overlays progressively reveal detail as users move between macro and micro map views.
- **Live Service Alerts:** Auto-refreshing indicator displays current MTA network disruptions so the dashboard reflects operational conditions.
- **Master-Detail Workflow:** The full-screen city map acts as the master view; selecting a venue opens a sliding analytical side panel for detailed station metrics.

## Tech Stack

- **React** and **Vite** for the frontend application.
- **Bootstrap** for layout, controls, and responsive UI structure.
- **Mapbox GL JS** through `react-map-gl` for the basemap, camera, and 3D city context.
- **Deck.gl** for high-performance geospatial overlays:
  - `GeoJsonLayer` for subway routes, stations, and isochrone polygons.
  - `ScatterplotLayer` for venue markers and selection halos.
  - `ColumnLayer` for 3D station crowd-density extrusions.
  - `TextLayer` for the fastest-station label.
- **Recharts** for comparative station analytics.

## Data Sources

The demo uses public-facing static data files and live service endpoints where available:

- **MTA Open Data: Subway Routes and Stops**
  - Local GeoJSON files in `public/data/subway_routes.geojson` and `public/data/subway_stops.geojson`.
- **MTA Open Data: Hourly and Daily Ridership**
  - Local processed JSON files in `public/data/hourly_ridership_weekday.json`, `public/data/hourly_ridership_weekend.json`, and `public/data/daily_ridership.json`.
- **MTA Live Service Alerts**
  - Real-time alert data used by the auto-refreshing service alert indicator.
- **Mapbox Isochrone API**
  - Runtime walking isochrone polygons for 5, 10, and 15-minute reachability around selected venues.
- **Local Venue Database**
  - `public/data/venues.geojson`, a curated NYC venue dataset used for search, map markers, and drilldown analysis.

## Installation & Running

From the repository root in a terminal, such as VScode Terminal, run the following commands:

```bash
cd demo
npm install
npm run dev
```

Then open the local URL printed by Vite, usually displayed as:

```bash
http://localhost:5173/project-team-20/
```

## Environment Variables

Mapbox is required for the 3D basemap and walking isochrone features.

A public Mapbox token is already included for local demo use through `.env.local`, so after cloning the repository you should be able to run the app without adding anything else.

If you want to use your own Mapbox token instead, create a `.env` file in the `demo` directory:

Create a `.env` file in the `demo` project root:

```bash
demo/.env
```

Add your Mapbox public access token:

```bash
VITE_MAPBOX_TOKEN=your_mapbox_token_here
```

The app includes a fallback message if `VITE_MAPBOX_TOKEN` is missing, but the full map experience requires this variable.

## Usage Guide

1. **Open Traffic Hub**
   - Launch the app and navigate to the Traffic Hub route from the demo interface.

2. **Search for a venue**
   - Click the **Select Event Venue...** input, type a venue name, and choose a result from the dropdown.

3. **Drill into the venue area**
   - Selecting a venue flies the map camera into the surrounding neighborhood and opens the analysis side panel.

4. **Inspect walking reachability**
   - Review the 5, 10, and 15-minute Mapbox isochrone polygons around the selected venue.

5. **Read the 3D station volumes**
   - Nearby station columns represent crowd density. Taller columns indicate heavier station load.

6. **Find the fastest station**
   - The app highlights the station with the lowest combined walk + wait time using a cyan ring and label.

7. **Use the temporal simulation**
   - Move the **Time Since Event Ended** slider from 0 to 120 minutes to model crowd decay after the event.

8. **Compare station options**
   - Use the Recharts bar chart to compare walk time and wait time across nearby stations.
   - Switch between Top 5, Top 10, and All station views from the station display control.

9. **Check live service alerts**
   - Use the alerts indicator to review current MTA disruptions that may affect venue dispersal.
