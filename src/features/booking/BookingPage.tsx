import { useBooking } from "./hooks/useBooking";
import { useAuth } from "../auth/useAuth";
import { BookingSummary } from "./components/BookingSummary";
import { SeatGrid } from "./components/SeatGrid";
import { TripPicker } from "./components/TripPicker";
import type { OccupancyZone } from "../../shared/types";

const TOTAL_SEATS = 40;

export function BookingPage() {
  const { user, signOut } = useAuth();
  const {
    trips,
    selectedTrip,
    selectedTripId,
    seats,
    selectedSeatNos,
    pendingSeatNos,
    loading,
    error,
    banner,
    notice,
    selectTrip,
    toggleSeat,
    bookSeats,
    cancelSeat,
    clearMySeats,
    dismissBanner,
  } = useBooking();

  if (!user) return null;

  const isAdmin = user.role === "admin";
  const bookedSeats = seats.filter((seat) => seat.bookedBy !== null);
  const mySeats = seats.filter((seat) => seat.bookedBy === user.id);
  const bookedCount = bookedSeats.length;
  const occupancy = (bookedCount / TOTAL_SEATS) * 100;
  const zone: OccupancyZone =
    occupancy <= 60 ? "green" : occupancy <= 90 ? "yellow" : "red";

  return (
    <main className="app-shell">
      <header className="topbar u-flex u-items-center u-between">
        <a
          className="brand type-brand u-flex u-items-center"
          href="#top"
          aria-label="Wayfare home"
        >
          <span className="brand-mark" aria-hidden="true">
            W
          </span>
          <span>
            wayfare<span className="brand-period">.</span>
          </span>
        </a>
        <div className="topbar-meta u-flex u-items-center">
          <span className={`role-chip type-eyebrow role-${user.role}`}>
            {user.role}
          </span>
          <span className="account-name type-small">{user.name}</span>
          <button
            className="signout-button type-small"
            type="button"
            onClick={signOut}
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="page-content" id="top">
        <div className="eyebrow type-eyebrow">
          BOOK YOUR JOURNEY <span> / </span> SELECT SEATS
        </div>
        <section className="journey-heading u-flex u-items-end u-between">
          <div>
            <h1 className="type-display">Choose your seat</h1>
            <p className="subtitle type-body">
              A little more room to make this trip yours.
            </p>
          </div>
          {selectedTrip && (
            <div
              className="trip-route"
              aria-label={`Route ${selectedTrip.origin} to ${selectedTrip.destination}`}
            >
              <span className="route-city type-label">
                {selectedTrip.origin}
              </span>
              <span className="route-line" aria-hidden="true">
                <span>→</span>
              </span>
              <span className="route-city type-label">
                {selectedTrip.destination}
              </span>
            </div>
          )}
        </section>

        <TripPicker
          trips={trips}
          selectedTrip={selectedTrip}
          selectedTripId={selectedTripId}
          onSelect={selectTrip}
        />

        {error && (
          <div className="error-banner type-small" role="alert">
            {error} Check that the local seat API is running.
          </div>
        )}
        {banner && (
          <div className="full-banner type-small" role="alert">
            <span className="banner-mark" aria-hidden="true">
              !
            </span>
            <p>{banner}</p>
            <button
              className="icon-button banner-dismiss"
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss full bus message"
              title="Dismiss"
            >
              ×
            </button>
          </div>
        )}
        {notice && (
          <div className="toast type-small" role="status">
            {notice}
          </div>
        )}

        <section className="booking-layout" aria-label="Seat booking">
          <SeatGrid
            seats={seats}
            userId={user.id}
            isAdmin={isAdmin}
            loading={loading}
            zone={zone}
            bookedCount={bookedCount}
            occupancy={occupancy}
            selectedSeatNos={selectedSeatNos}
            pendingSeatNos={pendingSeatNos}
            coach={selectedTrip?.coach ?? "YOUR COACH"}
            onToggle={toggleSeat}
          />
          <BookingSummary
            isAdmin={isAdmin}
            seats={seats}
            mySeats={mySeats}
            selectedSeatNos={selectedSeatNos}
            pendingSeatNos={pendingSeatNos}
            selectedTrip={selectedTrip}
            onCancel={(seatNo) => void cancelSeat(seatNo)}
            onToggle={toggleSeat}
            onClear={() => void clearMySeats()}
            onBook={() => void bookSeats()}
          />
        </section>

        <footer className="page-footer type-eyebrow u-flex u-items-center u-between">
          <span className="type-caption">
            WAYFARE <span>·</span> YOUR JOURNEY, YOUR WAY
          </span>
          <span className="type-caption">
            Seats update live <i className="live-dot" />
          </span>
        </footer>
      </div>
    </main>
  );
}
