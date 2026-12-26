import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

export const projectRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const dataPaths = {
  database: join(projectRoot, "db.json"),
  users: join(projectRoot, "server", "data", "users.json"),
};

const production = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;
if (production && (!sessionSecret || !process.env.ADMIN_PASSWORD)) {
  throw new Error(
    "SESSION_SECRET and ADMIN_PASSWORD must be set in production.",
  );
}

export const config = {
  production,
  host: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.API_PORT ?? 3001),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",
  adminEmail: (process.env.ADMIN_EMAIL ?? "admin@wayfare.test")
    .trim()
    .toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD ?? "wayfare-admin",
  sessionSecret: sessionSecret ?? randomBytes(48).toString("base64url"),
  sessionCookieName: "wayfare.sid",
  totalSeats: 40,
  fullBusMessage: "This bus is full. Please book a seat on an alternative bus.",
};
