import { venues } from "../mockData";

export default function VenueSelector({ selectedVenueId, onSelectVenue }) {
  return (
    <div className="traffic-venue-selector">
      <label htmlFor="venue-selector" className="traffic-slider-label">
        Select Event Venue...
      </label>
      <select
        id="venue-selector"
        className="form-select form-select-sm traffic-venue-select"
        value={selectedVenueId || ""}
        onChange={(event) => onSelectVenue(event.target.value)}
      >
        <option value="">Choose a venue</option>
        {venues.map((venue) => (
          <option key={venue.id} value={venue.id}>
            {venue.name}
          </option>
        ))}
      </select>
    </div>
  );
}
