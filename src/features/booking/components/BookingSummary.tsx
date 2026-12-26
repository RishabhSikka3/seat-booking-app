import type { Seat, Trip } from "../../../shared/types";

interface BookingSummaryProps {
  isAdmin: boolean;
  seats: Seat[];
  mySeats: Seat[];
  selectedSeatNos: number[];
  pendingSeatNos: number[];
  selectedTrip: Trip | null;
  onCancel: (seatNo: number) => void;
  onToggle: (seatNo: number) => void;
  onClear: () => void;
  onBook: () => void;
}

export function BookingSummary({
  isAdmin,
  seats,
  mySeats,
  selectedSeatNos,
  pendingSeatNos,
  selectedTrip,
  onCancel,
  onToggle,
  onClear,
  onBook,
}: BookingSummaryProps) {
  const bookedSeats = seats.filter((seat) => seat.bookedBy !== null);
  if (isAdmin) {
    return (
      <aside className="summary-panel panel" aria-labelledby="summary-title">
        <div className="summary-heading u-flex u-items-start u-between">
          <div>
            <div className="section-kicker type-eyebrow">ADMIN VIEW</div>
            <h2 className="type-heading" id="summary-title">
              Passenger manifest
            </h2>
          </div>
          <span className="selection-count type-label">
            {bookedSeats.length}
          </span>
        </div>
        <p className="manifest-intro type-small">
          Passenger names for this trip’s booked seats.
        </p>
        {bookedSeats.length ? (
          <ul className="manifest-list">
            {bookedSeats.map((seat) => (
              <li
                className="manifest-row u-flex u-items-center u-between"
                key={seat.seatNo}
              >
                <span className="manifest-seat type-label">
                  Seat {String(seat.seatNo).padStart(2, "0")}
                </span>
                <span className="manifest-name type-small">
                  {seat.passengerName ?? "Guest passenger"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-selection type-small">
            No passengers have booked this trip yet.
          </div>
        )}
        <p className="secure-note type-caption">
          Names are visible to admins only.
        </p>
      </aside>
    );
  }

  const seatsInSummary = [
    ...mySeats.map((seat) => ({ seat, isDraft: false })),
    ...seats
      .filter((seat) => selectedSeatNos.includes(seat.seatNo))
      .map((seat) => ({ seat, isDraft: true })),
  ].sort((left, right) => left.seat.seatNo - right.seat.seatNo);

  return (
    <aside className="summary-panel panel" aria-labelledby="summary-title">
      <div className="summary-heading u-flex u-items-start u-between">
        <div>
          <div className="section-kicker type-eyebrow">YOUR SELECTION</div>
          <h2 className="type-heading" id="summary-title">
            Seats for you
          </h2>
        </div>
        <span className="selection-count type-label">
          {seatsInSummary.length}
        </span>
      </div>
      {seatsInSummary.length > 0 ? (
        <>
          <ul className="selected-seats">
            {seatsInSummary.map(({ seat, isDraft }) => (
              <li
                className={`selected-seat u-flex u-items-center u-between${isDraft ? " selected-seat-draft" : ""}`}
                key={seat.seatNo}
              >
                <span className="selected-seat-label type-small">
                  <span className="selected-seat-check" aria-hidden="true">
                    ✓
                  </span>
                  Seat {String(seat.seatNo).padStart(2, "0")}
                  {isDraft && (
                    <span className="draft-label type-caption">Selected</span>
                  )}
                </span>
                <button
                  className="remove-seat"
                  type="button"
                  onClick={() =>
                    isDraft ? onToggle(seat.seatNo) : onCancel(seat.seatNo)
                  }
                  disabled={pendingSeatNos.includes(seat.seatNo)}
                  aria-label={`Remove seat ${seat.seatNo}`}
                  title={`Remove seat ${seat.seatNo}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <button
            className="clear-button type-small"
            type="button"
            onClick={onClear}
          >
            Clear all seats
          </button>
        </>
      ) : (
        <div className="empty-selection">
          <span className="empty-icon" aria-hidden="true">
            ＋
          </span>
          <p className="type-label">No seats selected yet</p>
          <span className="type-caption">
            Choose an available seat to add it here.
          </span>
        </div>
      )}
      <div className="summary-rule" />
      <div className="trip-details">
        <div className="section-kicker type-eyebrow">JOURNEY DETAILS</div>
        <div className="detail-row type-small u-flex u-between">
          <span>Route</span>
          <strong>
            {selectedTrip
              ? `${selectedTrip.origin} → ${selectedTrip.destination}`
              : "—"}
          </strong>
        </div>
        <div className="detail-row type-small u-flex u-between">
          <span>Departure</span>
          <strong>{selectedTrip?.departure ?? "—"}</strong>
        </div>
        <div className="detail-row type-small u-flex u-between">
          <span>Coach</span>
          <strong>{selectedTrip?.coach ?? "—"}</strong>
        </div>
      </div>
      <button
        className="continue-button type-button"
        type="button"
        onClick={onBook}
        disabled={selectedSeatNos.length === 0 || pendingSeatNos.length > 0}
      >
        Book Seats <span aria-hidden="true">→</span>
      </button>
      <p className="secure-note type-caption">
        <span aria-hidden="true">⌑</span> Your selection is saved for this trip
      </p>
    </aside>
  );
}
