import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import connectDb from "./config/dbConnect.js";
import bodyParser from "body-parser";

import authRoute from "./routes/authRoute.js";
import chatRoute from "./routes/chatRoute.js";
import statusRoute from "./routes/statusRoute.js";

import { initializeSocket } from "./services/socketService.js";
import corsOptions from "./config/corsConfig.js";
import http from "http";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

app.use(cors(corsOptions));

app.use(express.json());
app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const aiGeneratedDir = path.resolve(__dirname, "uploads/ai-generated");
fs.mkdirSync(aiGeneratedDir, { recursive: true });
app.use("/uploads/ai-generated", express.static(aiGeneratedDir));

let ioRef = null;
app.use((req, res, next) => {
  if (ioRef) {
    req.io = ioRef;
    req.socketUserMap = ioRef.socketUserMap;
  }
  next();
});

app.get("/", (req, res) => {
  res.send("API is running 🚀");
});

const handleHealth = (req, res) => {
  res.status(200).json({
    service: "monolith",
    status: "ok",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

app.get("/health", handleHealth);
app.get("/api/health", handleHealth);

app.use("/api/auth", authRoute);
app.use("/api/chat", chatRoute);
app.use("/api/status", statusRoute);

const isDirectRun =
  process.argv[1] &&
  path.resolve(__filename).toLowerCase() ===
    path.resolve(process.argv[1]).toLowerCase();

if (isDirectRun) {
  if (process.env.MONOLITH_MODE === "true") {
    const server = http.createServer(app);
    ioRef = initializeSocket(server);
    app.set("io", ioRef);
    connectDb();
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT} (monolith mode)`);
    });
  } else {
    const { startAllServices } = await import("./microservices/start-all.js");
    await startAllServices();
  }
}

export default app;
