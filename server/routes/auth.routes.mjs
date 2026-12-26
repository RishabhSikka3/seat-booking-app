import { randomBytes, randomUUID } from "node:crypto";
import { Router } from "express";
import { config } from "../config.mjs";
import {
  hashPassword,
  passwordMatches,
  publicUser,
  establishSession,
} from "../services/passwords.mjs";

export function createAuthRouter({ userStore, requireUser }) {
  const router = Router();

  router.get("/session", (request, response) => {
    const sessionUser = request.session.user;
    const account = sessionUser ? userStore.findById(sessionUser.id) : null;
    response.json({
      user:
        account && account.role === sessionUser.role
          ? publicUser(account)
          : null,
    });
  });

  router.post("/signup", async (request, response, next) => {
    try {
      const name =
        typeof request.body.name === "string" ? request.body.name.trim() : "";
      const email =
        typeof request.body.email === "string"
          ? request.body.email.trim().toLowerCase()
          : "";
      const password =
        typeof request.body.password === "string" ? request.body.password : "";

      if (name.length < 2 || name.length > 80) {
        response
          .status(400)
          .json({ message: "Enter a name between 2 and 80 characters." });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        response.status(400).json({ message: "Enter a valid email address." });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        response
          .status(400)
          .json({ message: "Use a password between 8 and 128 characters." });
        return;
      }
      if (userStore.findByEmail(email)) {
        response
          .status(409)
          .json({ message: "An account with this email already exists." });
        return;
      }

      const salt = randomBytes(16).toString("hex");
      const account = userStore.create({
        id: `customer-${randomUUID()}`,
        name,
        email,
        role: "customer",
        salt,
        passwordHash: hashPassword(password, salt).toString("hex"),
      });
      const user = publicUser(account);
      await establishSession(request, user);
      response.status(201).json({ user });
    } catch (error) {
      next(error);
    }
  });

  router.post("/login", async (request, response, next) => {
    try {
      const email =
        typeof request.body.email === "string"
          ? request.body.email.trim().toLowerCase()
          : "";
      const password =
        typeof request.body.password === "string" ? request.body.password : "";
      const role = request.body.role;
      const account = userStore.findByEmail(email);

      if (
        !account ||
        account.role !== role ||
        !passwordMatches(password, account)
      ) {
        response
          .status(401)
          .json({ message: "Email, password, or account type is incorrect." });
        return;
      }

      const user = publicUser(account);
      await establishSession(request, user);
      response.json({ user });
    } catch (error) {
      next(error);
    }
  });

  router.post("/logout", requireUser, (request, response, next) => {
    request.session.destroy((error) => {
      if (error) {
        next(error);
        return;
      }
      response.clearCookie(config.sessionCookieName, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
      response.status(204).end();
    });
  });

  return router;
}
