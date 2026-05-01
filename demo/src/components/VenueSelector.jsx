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

  useEffect(() => {
    function handlePointerDown(event) {
      if (!wrapperRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);
  
  const filteredVenues = useMemo(() => {
    const normalizedQuery = inputValue.trim().toLowerCase();

    if (!normalizedQuery || selectedVenue?.name === inputValue) {
      return venues;
    }

    return venues.filter((venue) =>
      `${venue.name} ${venue.shortName}`.toLowerCase().includes(normalizedQuery),
    );
  }, [inputValue, selectedVenue?.name, venues]);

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
