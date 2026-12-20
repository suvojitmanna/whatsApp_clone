import fs from "fs";
import path from "path";
import connectDb from "../../config/dbConnect.js";
import statusRoute from "../../routes/statusRoute.js";
import { PORTS, SERVER_ROOT } from "../shared/env.js";
import { createServiceApp, startServiceServer } from "../shared/createServiceApp.js";
import { createRealtimeClient } from "../shared/realtimeClient.js";

fs.mkdirSync(path.join(SERVER_ROOT, "uploads"), { recursive: true });

const realtime = createRealtimeClient("status-service");
const { app } = createServiceApp({
  serviceName: "status-service",
  port: PORTS.status,
  routes: ["/api/status/*"],
  requiresDb: true,
});

app.set("io", realtime.io);
app.use(realtime.middleware);
app.use("/api/status", statusRoute);

connectDb();

startServiceServer({
  app,
  serviceName: "status-service",
  port: PORTS.status,
  onShutdown: () => realtime.close(),
});
