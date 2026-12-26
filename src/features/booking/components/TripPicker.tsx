import { useId } from "react";
import type { Trip } from "../../../shared/types";

interface TripPickerProps {
  trips: Trip[];
  selectedTrip: Trip | null;
  selectedTripId: string | null;
  onSelect: (tripId: string) => void;
}

export function TripPicker({
  trips,
  selectedTrip,
  selectedTripId,
  onSelect,
}: TripPickerProps) {
  const selectId = useId();

  return (
    <section className="trip-picker panel" aria-label="Choose a trip">
      <div className="trip-picker-copy">
        <div className="section-kicker type-eyebrow">YOUR NEXT RIDE</div>
        <label className="trip-select-label type-label" htmlFor={selectId}>
          Select a trip
        </label>
      </div>
      <select
        className="trip-select type-small"
        id={selectId}
        value={selectedTripId ?? ""}
        onChange={(event) => onSelect(event.target.value)}
        disabled={trips.length === 0}
      >
        {trips.map((trip) => (
          <option value={trip.id} key={trip.id}>
            {trip.origin} → {trip.destination} · {trip.departure} · {trip.coach}
          </option>
        ))}
      </select>
      {selectedTrip && (
        <div className="trip-picker-meta type-caption">
          <span>{selectedTrip.duration}</span>
          <span>{selectedTrip.arrival} arrival</span>
          <strong>₹{selectedTrip.fare}</strong>
        </div>
      )}
    </section>
  );
}
