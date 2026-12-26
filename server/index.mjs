import { createServer } from "node:http";
import { createApp } from "./app.mjs";
import { config } from "./config.mjs";
import { userStore } from "./storage/json-store.mjs";

userStore.syncBookings();

createServer(createApp()).listen(config.port, config.host, () => {
  console.log(`Wayfare API listening at http://${config.host}:${config.port}`);
  console.log(`Allowed browser origin: ${config.frontendOrigin}`);
  console.log(
    "Admin credentials are configured with ADMIN_EMAIL and ADMIN_PASSWORD.",
  );
});
