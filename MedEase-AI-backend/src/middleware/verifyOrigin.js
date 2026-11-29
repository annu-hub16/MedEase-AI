const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const writeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function verifyOrigin(req, res, next) {
  if (!writeMethods.has(req.method)) return next();

  const origin = req.get("origin");
  // Requests without Origin (e.g. curl or server-to-server calls) are allowed.
  if (!origin || allowedOrigins.includes(origin)) return next();

  return res.status(403).json({ error: "Request origin is not allowed." });
}
