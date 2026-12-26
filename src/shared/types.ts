export type UserRole = "customer" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Trip {
  id: string;
  origin: string;
  destination: string;
  departure: string;
  arrival: string;
  duration: string;
  coach: string;
  fare: number;
}

export interface Seat {
  seatNo: number;
  bookingId: string | null;
  bookedBy: string | null;
  passengerName: string | null;
}

export type SeatState = "free" | "others" | "mine";

export type OccupancyZone = "green" | "yellow" | "red";
