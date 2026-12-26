import { createContext } from "react";
import type { Seat, Trip } from "../../../shared/types";

export type BookingState = {
  trips: Trip[];
  selectedTripId: string | null;
  seats: Seat[];
  selectedSeatNos: number[];
  pendingSeatNos: number[];
  loading: boolean;
  error: string | null;
  banner: string | null;
  notice: string | null;
};

export interface BookingContextValue extends BookingState {
  selectedTrip: Trip | null;
  selectTrip: (tripId: string) => void;
  toggleSeat: (seatNo: number) => void;
  bookSeats: () => Promise<void>;
  cancelSeat: (seatNo: number, showConfirmation?: boolean) => Promise<boolean>;
  clearMySeats: () => Promise<void>;
  dismissBanner: () => void;
}

export const BookingContext = createContext<BookingContextValue | null>(null);
