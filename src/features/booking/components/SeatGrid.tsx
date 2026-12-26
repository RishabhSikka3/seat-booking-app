import type { OccupancyZone, Seat, SeatState } from "../../../shared/types";

const SEAT_STATES: Array<{ id: SeatState; label: string; symbol: string }> = [
  { id: "free", label: "Available", symbol: "+" },
  { id: "others", label: "Booked", symbol: "×" },
  { id: "mine", label: "Your seat", symbol: "✓" },
];

function seatState(seat: Seat, userId: string): SeatState {
  if (seat.bookedBy === userId) return "mine";
  if (seat.bookedBy) return "others";
  return "free";
}

interface SeatGridProps {
  seats: Seat[];
  userId: string;
  isAdmin: boolean;
  loading: boolean;
  zone: OccupancyZone;
  bookedCount: number;
  occupancy: number;
  selectedSeatNos: number[];
  pendingSeatNos: number[];
  coach: string;
  onToggle: (seatNo: number) => void;
}

export function SeatGrid({
  seats,
  userId,
  isAdmin,
  loading,
  zone,
  bookedCount,
  occupancy,
  selectedSeatNos,
  pendingSeatNos,
  coach,
  onToggle,
}: SeatGridProps) {
  return (
    <div className="seat-panel panel">
      <div className="panel-heading u-flex u-items-start u-between">
        <div>
          <div className="section-kicker type-eyebrow">
            {coach}
            <span>·</span>40 SEATS
          </div>
          <h2 className="type-heading">
            {isAdmin ? "Passenger seats" : "Pick your place"}
          </h2>
        </div>
        <div
          className={`occupancy-chip type-eyebrow zone-${zone}`}
          aria-live="polite"
        >
          <span className="zone-dot" />
          {zone} zone
        </div>
      </div>

      <div className="occupancy-summary type-small u-flex u-items-center u-between">
        <span>
          <strong>{bookedCount}/40</strong> seats booked
        </span>
        <strong className="occupancy-percent">
          {Number(occupancy.toFixed(1))}%
        </strong>
      </div>
      <div
        className={`occupancy-track zone-${zone}`}
        role="progressbar"
        aria-label="Bus occupancy"
        aria-valuenow={bookedCount}
        aria-valuemin={0}
        aria-valuemax={40}
      >
        <span style={{ width: `${occupancy}%` }} />
      </div>

      <div className="coach-label type-eyebrow u-flex u-items-center u-between">
        <span>FRONT OF COACH</span>
        <span className="driver-mark" aria-label="Driver at front">
          ◉
        </span>
      </div>
      <div className="seat-grid" aria-label="40-seat bus layout">
        {loading ? (
          <div className="grid-state type-small" role="status">
            Loading seats…
          </div>
        ) : (
          seats.map((seat) => {
            const isDraft = selectedSeatNos.includes(seat.seatNo);
            const state =
              isDraft && seat.bookedBy === null
                ? "mine"
                : seatState(seat, userId);
            const isPending = pendingSeatNos.includes(seat.seatNo);
            const adminSeatLabel =
              isAdmin && seat.passengerName
                ? `, passenger ${seat.passengerName}`
                : "";
            return (
              <button
                className={`seat seat-${state}${isPending ? " seat-pending" : ""}`}
                key={seat.seatNo}
                type="button"
                onClick={() => onToggle(seat.seatNo)}
                disabled={isAdmin || isPending}
                aria-label={`Seat ${seat.seatNo}, ${SEAT_STATES.find((item) => item.id === state)?.label}${adminSeatLabel}`}
                aria-pressed={state === "mine"}
                aria-busy={isPending}
                title={
                  isDraft
                    ? `Seat ${seat.seatNo}: selected, not booked yet`
                    : isAdmin && seat.passengerName
                      ? `Seat ${seat.seatNo}: ${seat.passengerName}`
                      : `Seat ${seat.seatNo}: ${SEAT_STATES.find((item) => item.id === state)?.label}`
                }
              >
                <span className="seat-number type-number">
                  {String(seat.seatNo).padStart(2, "0")}
                </span>
                <span className="seat-symbol type-caption" aria-hidden="true">
                  {isPending
                    ? "·"
                    : SEAT_STATES.find((item) => item.id === state)?.symbol}
                </span>
              </button>
            );
          })
        )}
      </div>

      {!loading && (
        <div className="seat-legend" aria-label="Seat status legend">
          {SEAT_STATES.map((item) => (
            <span
              className="legend-item type-small u-flex u-items-center"
              key={item.id}
            >
              <span
                className={`legend-swatch seat-${item.id}`}
                aria-hidden="true"
              >
                {item.symbol}
              </span>
              {item.label}
            </span>
          ))}
        </div>
      )}
      <p className="threshold-note type-caption">
        Zone thresholds: green ≤60% <span>·</span> yellow &gt;60–90%{" "}
        <span>·</span> red &gt;90%
      </p>
    </div>
  );
}
