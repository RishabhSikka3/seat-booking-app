import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname } from "node:path";
import { config, dataPaths } from "../config.mjs";

mkdirSync(dirname(dataPaths.users), { recursive: true });

function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  const temporaryPath = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, {
    mode: 0o600,
  });
  renameSync(temporaryPath, path);
}

function loadUsers() {
  const users = readJson(dataPaths.users, []);
  if (!users.some((user) => user.role === "admin")) {
    const salt = randomBytes(16).toString("hex");
    users.push({
      id: "wayfare-admin",
      name: "Wayfare Admin",
      email: config.adminEmail,
      role: "admin",
      salt,
      passwordHash: scryptSync(config.adminPassword, salt, 64).toString("hex"),
    });
    writeJson(dataPaths.users, users);
  }
  return users;
}

let users = loadUsers();

function persistUsers() {
  writeJson(dataPaths.users, users);
}

export const userStore = {
  findById(id) {
    return users.find((user) => user.id === id) ?? null;
  },
  findByEmail(email) {
    return users.find((user) => user.email === email) ?? null;
  },
  create(user) {
    users.push(user);
    persistUsers();
    return user;
  },
  syncBookings() {
    const database = databaseStore.read();
    const usersById = new Map(users.map((user) => [user.id, user]));
    let usersChanged = false;
    let databaseChanged = false;

    database.bookings.forEach((booking, index) => {
      let user = usersById.get(booking.userId);
      if (!user) {
        const salt = randomBytes(16).toString("hex");
        const name = booking.passengerName || `Demo Passenger ${index + 1}`;
        const localPart =
          name
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ".")
            .replace(/^\.|\.$/g, "") || `passenger${index + 1}`;
        const usedEmails = new Set(
          users.map((candidate) => candidate.email.toLowerCase()),
        );
        let email = `${localPart}@wayfare.test`;
        let suffix = 2;
        while (usedEmails.has(email)) {
          email = `${localPart}.${suffix}@wayfare.test`;
          suffix += 1;
        }
        user = {
          id: booking.userId,
          name,
          email,
          role: "customer",
          salt,
          passwordHash: scryptSync(
            randomBytes(32).toString("base64url"),
            salt,
            64,
          ).toString("hex"),
        };
        users.push(user);
        usersById.set(user.id, user);
        usersChanged = true;
      }

      if (user.role === "customer" && booking.passengerName !== user.name) {
        booking.passengerName = user.name;
        databaseChanged = true;
      }
    });

    if (usersChanged) persistUsers();
    if (databaseChanged) databaseStore.write(database);
  },
};

export const databaseStore = {
  read() {
    return readJson(dataPaths.database, { trips: [], bookings: [] });
  },
  write(database) {
    writeJson(dataPaths.database, database);
  },
};
