import fs from "fs";
import path from "path";
import connectDb from "../../config/dbConnect.js";
import authRoute from "../../routes/authRoute.js";
import { INTERNAL_SECRET, PORTS, SERVER_ROOT, SERVICE_URLS } from "../shared/env.js";
import { createServiceApp, startServiceServer } from "../shared/createServiceApp.js";
import { createRealtimeClient } from "../shared/realtimeClient.js";

process.env.MICROSERVICE_AUTH = "true";
process.env.AI_SERVICE_URL = SERVICE_URLS.ai;
process.env.INTERNAL_SERVICE_SECRET = INTERNAL_SECRET;

fs.mkdirSync(path.join(SERVER_ROOT, "uploads"), { recursive: true });

const realtime = createRealtimeClient("auth-service");
const { app } = createServiceApp({
  serviceName: "auth-service",
  port: PORTS.auth,
  routes: ["/api/auth/*"],
  requiresDb: true,
});

app.set("io", realtime.io);
app.use(realtime.middleware);
app.use("/api/auth", authRoute);

connectDb();

startServiceServer({
  app,
  serviceName: "auth-service",
  port: PORTS.auth,
  onShutdown: () => realtime.close(),
});
