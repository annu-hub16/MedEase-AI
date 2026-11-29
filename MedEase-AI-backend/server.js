import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { rateLimit } from "express-rate-limit";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { pool, initializeDatabase, closeDatabase } from "./src/db.js";
import { requireAuth } from "./src/middleware/requireAuth.js";
import { verifyOrigin } from "./src/middleware/verifyOrigin.js";
import authRoutes from "./src/routes/auth.js";
import dashboardRoutes from "./src/routes/dashboard.js";
import reminderRoutes from "./src/routes/reminders.js";
import documentRoutes from "./src/routes/documents.js";
import preferenceRoutes from "./src/routes/preferences.js";
import documentAnalysisRoutes from "./src/routes/documentAnalysis.js";
import taskRoutes from "./src/routes/tasks.js";

const app = express();
const PORT = Number.parseInt(process.env.PORT || "5000", 10);
const isProduction = process.env.NODE_ENV === "production";
const cookieName = process.env.SESSION_COOKIE_NAME || "medease.sid";
const sessionSecret = process.env.SESSION_SECRET || "";
const frontendOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (sessionSecret.length < 32 || /replace_this|change_me|your_secret/i.test(sessionSecret)) {
  throw new Error("Set SESSION_SECRET to a unique random value of at least 32 characters in your .env file.");
}

const trustProxy = Number.parseInt(process.env.TRUST_PROXY || "0", 10);
if (trustProxy > 0) app.set("trust proxy", trustProxy);

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || frontendOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("CORS: origin is not allowed."));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
}));
app.use(express.json({ limit: "1mb" }));
app.use(verifyOrigin);

const PgSession = connectPgSimple(session);
app.use(session({
  name: cookieName,
  store: new PgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true,
  }),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: process.env.SESSION_SAME_SITE || "lax",
    maxAge: (Number.parseInt(process.env.SESSION_MAX_AGE_DAYS || "7", 10) || 7) * 24 * 60 * 60 * 1000,
    path: "/",
  },
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Try again later." },
});

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected", service: "MedEase AI API" });
  } catch {
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api", requireAuth);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/documents", documentAnalysisRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/preferences", preferenceRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

app.use((error, _req, res, _next) => {
  if (res.headersSent) return;

  if (error.message?.startsWith("CORS:")) {
    return res.status(403).json({ error: "This frontend origin is not allowed by the API." });
  }

  console.error(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  res.status(status).json({
    error: status >= 500 ? "Internal server error." : error.message,
  });
});

let server;

async function start() {
  await mkdir(path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads"), { recursive: true });
  await initializeDatabase();

  server = app.listen(PORT, () => {
    console.log(`MedEase AI API listening on http://localhost:${PORT}`);
    console.log(`Allowed frontend origin(s): ${frontendOrigins.join(", ")}`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeDatabase();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start().catch(async (error) => {
  console.error("Unable to start MedEase AI API:", error);
  await closeDatabase().catch(() => {});
  process.exit(1);
});
