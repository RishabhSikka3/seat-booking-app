# Wayfare Seat Booking

A React, TypeScript, and Vite seat-booking app backed by a protected Express API. Trips and bookings are persisted in `db.json`; runtime user password hashes are stored in `server/data/users.json`, which is excluded from Git.

## Project structure

- `src/app` contains the root app/session gate.
- `src/features/auth` owns sign-in, sign-up, and cookie-session state.
- `src/features/booking` owns trip selection, seat selection, summaries, and booking state.
- `src/shared` contains types shared by UI features.
- `server/routes` contains auth and trip endpoints; `server/middleware`, `server/services`, and `server/storage` own authorization, password/session helpers, and JSON persistence.
- `server/index.mjs` starts the API; `server/app.mjs` composes Express middleware and routes.

## Run locally

### Prerequisites

- Node.js 20 or newer
- npm

### 1. Install dependencies

```sh
npm install
```

### 2. Start the API

```sh
npm run dev:api
```

The API runs at `http://localhost:3001`.

### 3. Start the frontend

In a second terminal:

```sh
npm run dev
```

Open the Vite URL printed in the terminal, usually `http://localhost:5173`. Vite proxies `/api` to the Express API, keeping the session cookie same-origin.

Run the API and frontend as separate processes. Do not start the API only and open `localhost:3001`, because the API does not serve the Vite development frontend.

## Development accounts

The local development admin is:

- Email: `admin@wayfare.test`
- Password: `wayfare-admin`

You can also create a customer account through the sign-up screen. Customer passwords are hashed with Node's scrypt and the server issues an HttpOnly, SameSite=Lax session cookie.

Optional API environment variables:

```text
ADMIN_EMAIL=admin@wayfare.test
ADMIN_PASSWORD=wayfare-admin
SESSION_SECRET=replace-with-a-long-random-value
FRONTEND_ORIGIN=http://localhost:5173
```

A local `server/data/users.json` file is created automatically if it is missing. It contains runtime password hashes and must not be committed.

## Local data reset

- `db.json` contains trips and bookings.
- `server/data/users.json` contains accounts and password hashes.

Stopping the API does not remove these files. To reset the demo manually, restore `db.json` to the desired trip/booking seed and delete `server/data/users.json`; it will be regenerated on API startup.

The development server uses an in-memory Express session store and JSON files. This is suitable for local demonstration, but not production persistence.

## Checks

```sh
npm run typecheck
npm run lint
npm run build
```
