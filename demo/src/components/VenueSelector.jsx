import { useEffect, useMemo, useRef, useState } from "react";

export default function VenueSelector({
  venues,
  selectedVenueId,
  onSelectVenue,
}) {
  const wrapperRef = useRef(null);
  const selectedVenue =
    venues.find((venue) => venue.id === selectedVenueId) || null;
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const inputValue = selectedVenue ? selectedVenue.name : query;

  /*
   * Close the custom dropdown when the user clicks elsewhere. This mimics the
   * behavior of a native select while preserving searchable input.
   */
  useEffect(() => {
    function handlePointerDown(event) {
      if (!wrapperRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);
  
  /*
   * Filter against the loaded venue database. When a venue is selected, the
   * input displays its full name but the opened menu still shows the full list.
   */
  const filteredVenues = useMemo(() => {
    const normalizedQuery = inputValue.trim().toLowerCase();

    if (!normalizedQuery || selectedVenue?.name === inputValue) {
      return venues;
    }

    return venues.filter((venue) =>
      `${venue.name} ${venue.shortName}`.toLowerCase().includes(normalizedQuery),
    );
  }, [inputValue, selectedVenue?.name, venues]);

  /*
   * Selection and clearing both delegate state ownership to TrafficHub so map
   * camera movement, station enrichment, and side-panel visibility remain in sync.
   */
  function selectVenue(venue) {
    onSelectVenue(venue.id);
    setQuery(venue.name);
    setIsOpen(false);
  }

  function clearVenue() {
    onSelectVenue("");
    setQuery("");
    setIsOpen(true);
  }

  return (
    <div className="traffic-venue-selector" ref={wrapperRef}>
      <label htmlFor="venue-selector" className="traffic-slider-label">
        Select Event Venue...
      </label>

      <div className="traffic-venue-combobox">
        <input
          id="venue-selector"
          className="form-control form-control-sm traffic-venue-select"
          type="text"
          value={inputValue}
          placeholder={venues.length ? "Type to Search Venues" : "Loading venues..."}
          autoComplete="off"
          disabled={!venues.length}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);

            if (selectedVenueId) {
              onSelectVenue("");
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsOpen(false);
            }
          }}
        />

        {selectedVenueId && (
          <button
            className="traffic-venue-clear"
            type="button"
            aria-label="Clear selected venue"
            onClick={clearVenue}
          >
            x
          </button>
        )}

        {isOpen && (
          <div className="traffic-venue-menu" role="listbox">
            {filteredVenues.length ? (
              filteredVenues.map((venue) => (
                <button
                  key={venue.id}
                  className={`traffic-venue-option ${
                    selectedVenueId === venue.id ? "is-selected" : ""
                  }`}
                  type="button"
                  role="option"
                  aria-selected={selectedVenueId === venue.id}
                  onClick={() => selectVenue(venue)}
                >
                  <span>{venue.name}</span>
                  <small>{venue.shortName}</small>
                </button>
              ))
            ) : (
              <div className="traffic-venue-empty">No venues found</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
