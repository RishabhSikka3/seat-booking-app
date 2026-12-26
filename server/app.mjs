import express from "express";
import session from "express-session";
import { config } from "./config.mjs";
import { createAuthMiddleware } from "./middleware/require-auth.mjs";
import { createAuthRouter } from "./routes/auth.routes.mjs";
import { createTripsRouter } from "./routes/trips.routes.mjs";
import { databaseStore, userStore } from "./storage/json-store.mjs";

export function createApp() {
  const app = express();
  const { requireUser, requireRole } = createAuthMiddleware(userStore);
  app.disable("x-powered-by");
  if (config.production) app.set("trust proxy", 1);

  app.use(express.json({ limit: "16kb" }));
  app.use(
    session({
      name: config.sessionCookieName,
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.production,
        maxAge: 8 * 60 * 60 * 1000,
        path: "/",
      },
    }),
  );

  app.use((request, response, next) => {
    response.set("X-Content-Type-Options", "nosniff");
    response.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.set("Cache-Control", "no-store");
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      const origin = request.get("origin");
      if (origin && origin !== config.frontendOrigin) {
        response
          .status(403)
          .json({ message: "Request origin is not allowed." });
        return;
      }
    }
    next();
  });

  app.use("/api/auth", createAuthRouter({ userStore, requireUser }));
  app.use(
    "/api/trips",
    createTripsRouter({
      databaseStore,
      requireUser,
      requireRole,
      fullBusMessage: config.fullBusMessage,
    }),
  );

  app.use((request, response) => {
    response.status(404).json({ message: "Endpoint not found." });
  });

  app.use((error, _request, response, next) => {
    console.error(error);
    if (response.headersSent) {
      next(error);
      return;
    }
    response
      .status(500)
      .json({ message: "The server could not complete the request." });
  });

  return app;
}
