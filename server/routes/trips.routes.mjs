import { randomUUID } from "node:crypto";
import { Router } from "express";

function serializeSeat(booking, seatNo, user) {
  if (!booking) {
    return { seatNo, bookingId: null, bookedBy: null, passengerName: null };
  }
  const ownBooking = booking.userId === user.id;
  const isAdmin = user.role === "admin";
  return {
    seatNo,
    bookingId: ownBooking || isAdmin ? String(booking.id) : null,
    bookedBy: isAdmin ? booking.userId : ownBooking ? user.id : "OTHER",
    passengerName: isAdmin ? booking.passengerName : null,
  };
}

function tripExists(database, tripId) {
  return database.trips.some((trip) => trip.id === tripId);
}

function validSeatNumber(value) {
  return Number.isInteger(value) && value >= 1 && value <= 40;
}

export function createTripsRouter({
  databaseStore,
  requireUser,
  requireRole,
  fullBusMessage,
}) {
  const router = Router();

  router.get("/", requireUser, (_request, response) => {
    response.json(databaseStore.read().trips);
  });

  router.get("/:tripId/seats", requireUser, (request, response) => {
    const database = databaseStore.read();
    const { tripId } = request.params;
    if (!tripExists(database, tripId)) {
      response.status(404).json({ message: "Trip not found." });
      return;
    }

    const bookings = database.bookings.filter(
      (booking) => booking.tripId === tripId,
    );
    const bySeat = new Map(
      bookings.map((booking) => [booking.seatNo, booking]),
    );
    response.json(
      Array.from({ length: 40 }, (_, index) => {
        const seatNo = index + 1;
        return serializeSeat(
          bySeat.get(seatNo),
          seatNo,
          request.authenticatedUser,
        );
      }),
    );
  });

  router.post(
    "/:tripId/bookings/batch",
    requireRole("customer"),
    (request, response) => {
      const database = databaseStore.read();
      const { tripId } = request.params;
      const { seatNos } = request.body;
      if (!tripExists(database, tripId)) {
        response.status(404).json({ message: "Trip not found." });
        return;
      }
      if (
        !Array.isArray(seatNos) ||
        seatNos.length === 0 ||
        seatNos.length > 40 ||
        !seatNos.every(validSeatNumber) ||
        new Set(seatNos).size !== seatNos.length
      ) {
        response.status(400).json({ message: "Choose valid, unique seats." });
        return;
      }

      const tripBookings = database.bookings.filter(
        (booking) => booking.tripId === tripId,
      );
      if (tripBookings.length + seatNos.length > 40) {
        response
          .status(409)
          .json({ code: "BUS_FULL", message: fullBusMessage });
        return;
      }
      const unavailableSeats = seatNos.filter((seatNo) =>
        tripBookings.some((booking) => booking.seatNo === seatNo),
      );
      if (unavailableSeats.length > 0) {
        response.status(409).json({
          message: `Seat${unavailableSeats.length === 1 ? "" : "s"} ${unavailableSeats.join(", ")} no longer available. Review your selection and retry.`,
        });
        return;
      }

      const user = request.authenticatedUser;
      const bookings = seatNos.map((seatNo) => ({
        id: randomUUID(),
        tripId,
        seatNo,
        userId: user.id,
        passengerName: user.name,
      }));
      database.bookings.push(...bookings);
      databaseStore.write(database);
      response.status(201).json({
        seats: bookings.map((booking) =>
          serializeSeat(booking, booking.seatNo, user),
        ),
      });
    },
  );

  router.post(
    "/:tripId/bookings",
    requireRole("customer"),
    (request, response) => {
      const database = databaseStore.read();
      const { tripId } = request.params;
      const seatNo = request.body.seatNo;
      if (!tripExists(database, tripId)) {
        response.status(404).json({ message: "Trip not found." });
        return;
      }
      if (!validSeatNumber(seatNo)) {
        response.status(400).json({ message: "Choose a valid seat." });
        return;
      }

      const tripBookings = database.bookings.filter(
        (booking) => booking.tripId === tripId,
      );
      if (tripBookings.some((booking) => booking.seatNo === seatNo)) {
        response
          .status(409)
          .json({ message: "That seat is no longer available." });
        return;
      }
      if (tripBookings.length >= 40) {
        response
          .status(409)
          .json({ code: "BUS_FULL", message: fullBusMessage });
        return;
      }

      const user = request.authenticatedUser;
      const booking = {
        id: randomUUID(),
        tripId,
        seatNo,
        userId: user.id,
        passengerName: user.name,
      };
      database.bookings.push(booking);
      databaseStore.write(database);
      response.status(201).json(serializeSeat(booking, seatNo, user));
    },
  );

  router.delete(
    "/:tripId/bookings/:seatNo",
    requireRole("customer"),
    (request, response) => {
      const database = databaseStore.read();
      const tripId = request.params.tripId;
      const seatNo = Number(request.params.seatNo);
      if (!tripExists(database, tripId) || !validSeatNumber(seatNo)) {
        response.status(404).json({ message: "Booking not found." });
        return;
      }
      const index = database.bookings.findIndex(
        (booking) =>
          booking.tripId === tripId &&
          booking.seatNo === seatNo &&
          booking.userId === request.authenticatedUser.id,
      );
      if (index < 0) {
        response.status(404).json({ message: "Your booking was not found." });
        return;
      }
      database.bookings.splice(index, 1);
      databaseStore.write(database);
      response.status(204).end();
    },
  );

  return router;
}
