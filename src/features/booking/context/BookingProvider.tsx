import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { useAuth } from "../../auth/useAuth";
import type { Seat, Trip } from "../../../shared/types";
import { BookingContext, type BookingState } from "./booking-context";

const API_URL = "/api";
const TOTAL_SEATS = 40;
const FULL_BUS_MESSAGE =
  "This bus is full. Please book a seat on an alternative bus.";

type BookingAction =
  | { type: "reset" }
  | { type: "trips-loaded"; trips: Trip[] }
  | { type: "trip-selected"; tripId: string }
  | { type: "bookings-loaded"; seats: Seat[] }
  | { type: "seat-updated"; seat: Seat }
  | { type: "selection-changed"; seatNos: number[] }
  | { type: "seats-booked"; seats: Seat[]; message: string }
  | { type: "pending"; seatNo: number; pending: boolean }
  | { type: "error"; message: string | null }
  | { type: "banner"; message: string | null }
  | { type: "notice"; message: string | null };

const initialState: BookingState = {
  trips: [],
  selectedTripId: null,
  seats: [],
  selectedSeatNos: [],
  pendingSeatNos: [],
  loading: true,
  error: null,
  banner: null,
  notice: null,
};

function bookingReducer(
  state: BookingState,
  action: BookingAction,
): BookingState {
  switch (action.type) {
    case "reset":
      return initialState;
    case "trips-loaded":
      return {
        ...state,
        trips: action.trips,
        selectedTripId: state.selectedTripId ?? action.trips[0]?.id ?? null,
        error: null,
      };
    case "trip-selected":
      return {
        ...state,
        selectedTripId: action.tripId,
        seats: [],
        selectedSeatNos: [],
        pendingSeatNos: [],
        loading: true,
        banner: null,
        error: null,
      };
    case "bookings-loaded":
      return {
        ...state,
        seats: action.seats,
        selectedSeatNos: [],
        loading: false,
        error: null,
      };
    case "seat-updated":
      return {
        ...state,
        seats: state.seats.map((seat) =>
          seat.seatNo === action.seat.seatNo ? action.seat : seat,
        ),
        banner: action.seat.bookedBy === null ? null : state.banner,
        error: null,
      };
    case "selection-changed":
      return { ...state, selectedSeatNos: action.seatNos, banner: null };
    case "seats-booked": {
      const updates = new Map(action.seats.map((seat) => [seat.seatNo, seat]));
      return {
        ...state,
        seats: state.seats.map((seat) => updates.get(seat.seatNo) ?? seat),
        selectedSeatNos: [],
        banner: null,
        error: null,
        notice: action.message,
      };
    }
    case "pending":
      return {
        ...state,
        pendingSeatNos: action.pending
          ? [...new Set([...state.pendingSeatNos, action.seatNo])]
          : state.pendingSeatNos.filter((seatNo) => seatNo !== action.seatNo),
      };
    case "error":
      return { ...state, error: action.message };
    case "banner":
      return { ...state, banner: action.message };
    case "notice":
      return { ...state, notice: action.message };
  }
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [state, dispatch] = useReducer(bookingReducer, initialState);
  const seatsRef = useRef<Seat[]>([]);
  const selectedSeatNosRef = useRef<number[]>([]);
  const activeTripIdRef = useRef<string | null>(null);
  const pendingRef = useRef(new Set<string>());
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      seatsRef.current = [];
      selectedSeatNosRef.current = [];
      activeTripIdRef.current = null;
      pendingRef.current.clear();
      dispatch({ type: "reset" });
      return;
    }

    const controller = new AbortController();
    async function loadTrips() {
      try {
        const response = await fetch(`${API_URL}/trips`, {
          credentials: "same-origin",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load available trips.");
        dispatch({
          type: "trips-loaded",
          trips: (await response.json()) as Trip[],
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        dispatch({
          type: "error",
          message:
            error instanceof Error ? error.message : "Could not load trips.",
        });
        dispatch({ type: "trips-loaded", trips: [] });
      }
    }
    void loadTrips();
    return () => controller.abort();
  }, [authLoading, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const tripId = state.selectedTripId ?? "";
    if (!tripId) return;
    activeTripIdRef.current = tripId;
    const controller = new AbortController();

    async function loadBookings() {
      try {
        const response = await fetch(
          `${API_URL}/trips/${encodeURIComponent(tripId)}/seats`,
          {
            credentials: "same-origin",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("Could not load trip bookings.");
        const seats = (await response.json()) as Seat[];
        if (activeTripIdRef.current !== tripId) return;
        seatsRef.current = seats;
        selectedSeatNosRef.current = [];
        dispatch({ type: "bookings-loaded", seats });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        if (activeTripIdRef.current !== tripId) return;
        seatsRef.current = Array.from({ length: TOTAL_SEATS }, (_, index) => ({
          seatNo: index + 1,
          bookingId: null,
          bookedBy: null,
          passengerName: null,
        }));
        selectedSeatNosRef.current = [];
        dispatch({ type: "bookings-loaded", seats: seatsRef.current });
        dispatch({
          type: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load trip bookings.",
        });
      }
    }
    void loadBookings();
    return () => controller.abort();
  }, [authLoading, state.selectedTripId, user]);

  useEffect(
    () => () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    },
    [],
  );

  const showNotice = useCallback((message: string) => {
    dispatch({ type: "notice", message });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(
      () => dispatch({ type: "notice", message: null }),
      4000,
    );
  }, []);

  const selectTrip = useCallback((tripId: string) => {
    if (tripId === activeTripIdRef.current) return;
    activeTripIdRef.current = tripId;
    seatsRef.current = [];
    selectedSeatNosRef.current = [];
    dispatch({ type: "trip-selected", tripId });
  }, []);

  const cancelSeat = useCallback(
    async (seatNo: number, showConfirmation = true) => {
      if (!user || user.role === "admin") return false;
      const tripId = activeTripIdRef.current;
      if (!tripId) return false;
      const pendingKey = `${tripId}:${seatNo}`;
      if (pendingRef.current.has(pendingKey)) return false;
      const currentSeat = seatsRef.current.find(
        (seat) => seat.seatNo === seatNo,
      );
      if (!currentSeat || currentSeat.bookedBy !== user.id) return false;

      pendingRef.current.add(pendingKey);
      dispatch({ type: "pending", seatNo, pending: true });
      try {
        const response = await fetch(
          `${API_URL}/trips/${encodeURIComponent(tripId)}/bookings/${seatNo}`,
          {
            method: "DELETE",
            credentials: "same-origin",
          },
        );
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as {
            message?: string;
          };
          throw new Error(body.message ?? "Seat cancellation failed.");
        }
        if (activeTripIdRef.current !== tripId) return false;
        const updatedSeat: Seat = {
          seatNo,
          bookingId: null,
          bookedBy: null,
          passengerName: null,
        };
        seatsRef.current = seatsRef.current.map((seat) =>
          seat.seatNo === seatNo ? updatedSeat : seat,
        );
        dispatch({ type: "seat-updated", seat: updatedSeat });
        if (showConfirmation)
          showNotice(`Seat #${seatNo} removed from your bookings.`);
        return true;
      } catch (error) {
        if (activeTripIdRef.current === tripId) {
          dispatch({
            type: "error",
            message:
              error instanceof Error
                ? error.message
                : "Seat cancellation failed.",
          });
        }
        return false;
      } finally {
        pendingRef.current.delete(pendingKey);
        if (activeTripIdRef.current === tripId)
          dispatch({ type: "pending", seatNo, pending: false });
      }
    },
    [showNotice, user],
  );

  const showUnavailableNotice = useCallback(
    (seatNo: number) => showNotice(`Seat ${seatNo} is unavailable.`),
    [showNotice],
  );

  const toggleSeat = useCallback(
    (seatNo: number) => {
      if (!user || user.role === "admin") return;
      const seat = seatsRef.current.find((item) => item.seatNo === seatNo);
      if (!seat) return;
      if (seat.bookedBy) {
        if (seat.bookedBy === user.id) void cancelSeat(seatNo);
        else showUnavailableNotice(seatNo);
        return;
      }
      const selection = selectedSeatNosRef.current.includes(seatNo)
        ? selectedSeatNosRef.current.filter((selected) => selected !== seatNo)
        : [...selectedSeatNosRef.current, seatNo].sort(
            (left, right) => left - right,
          );
      selectedSeatNosRef.current = selection;
      dispatch({ type: "selection-changed", seatNos: selection });
    },
    [cancelSeat, showUnavailableNotice, user],
  );

  const bookSeats = useCallback(async () => {
    if (!user || user.role !== "customer") return;
    const tripId = activeTripIdRef.current;
    const seatNos = [...selectedSeatNosRef.current];
    if (!tripId || seatNos.length === 0) return;
    const pendingKeys = seatNos.map((seatNo) => `${tripId}:${seatNo}`);
    if (pendingKeys.some((key) => pendingRef.current.has(key))) return;
    pendingKeys.forEach((key) => pendingRef.current.add(key));
    seatNos.forEach((seatNo) =>
      dispatch({ type: "pending", seatNo, pending: true }),
    );

    try {
      const response = await fetch(
        `${API_URL}/trips/${encodeURIComponent(tripId)}/bookings/batch`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seatNos }),
        },
      );
      const body = (await response.json().catch(() => ({}))) as {
        code?: string;
        message?: string;
        seats?: Seat[];
      };
      if (!response.ok) {
        if (body.code === "BUS_FULL") {
          dispatch({
            type: "banner",
            message: body.message ?? FULL_BUS_MESSAGE,
          });
          return;
        }
        throw new Error(body.message ?? "Could not book the selected seats.");
      }
      if (activeTripIdRef.current !== tripId) return;
      const bookedSeats = body.seats ?? [];
      seatsRef.current = seatsRef.current.map(
        (seat) =>
          bookedSeats.find((booked) => booked.seatNo === seat.seatNo) ?? seat,
      );
      selectedSeatNosRef.current = [];
      dispatch({
        type: "seats-booked",
        seats: bookedSeats,
        message: `Seat${seatNos.length === 1 ? "" : "s"} ${seatNos.map((seatNo) => `#${seatNo}`).join(", ")} booked successfully.`,
      });
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(
        () => dispatch({ type: "notice", message: null }),
        5000,
      );
    } catch (error) {
      if (activeTripIdRef.current === tripId) {
        dispatch({
          type: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not book the selected seats.",
        });
      }
    } finally {
      pendingKeys.forEach((key) => pendingRef.current.delete(key));
      if (activeTripIdRef.current === tripId)
        seatNos.forEach((seatNo) =>
          dispatch({ type: "pending", seatNo, pending: false }),
        );
    }
  }, [user]);

  const clearMySeats = useCallback(async () => {
    const selectedCount = selectedSeatNosRef.current.length;
    selectedSeatNosRef.current = [];
    dispatch({ type: "selection-changed", seatNos: [] });
    const mySeatNos = seatsRef.current
      .filter((seat) => seat.bookedBy === user?.id)
      .map((seat) => seat.seatNo);
    const canceled = await Promise.all(
      mySeatNos.map((seatNo) => cancelSeat(seatNo, false)),
    );
    const canceledCount = canceled.filter(Boolean).length;
    if (canceledCount > 0)
      showNotice(
        `Removed ${canceledCount} booked seat${canceledCount === 1 ? "" : "s"}.`,
      );
    else if (selectedCount > 0)
      showNotice(
        `Removed ${selectedCount} selected seat${selectedCount === 1 ? "" : "s"}.`,
      );
  }, [cancelSeat, showNotice, user?.id]);

  const dismissBanner = useCallback(
    () => dispatch({ type: "banner", message: null }),
    [],
  );
  const selectedTrip =
    state.trips.find((trip) => trip.id === state.selectedTripId) ?? null;

  return (
    <BookingContext.Provider
      value={{
        ...state,
        selectedTrip,
        selectTrip,
        toggleSeat,
        bookSeats,
        cancelSeat,
        clearMySeats,
        dismissBanner,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}
