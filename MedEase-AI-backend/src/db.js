import { Pool } from "pg";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Copy .env.example to .env and configure Supabase.");
}

// node-postgres replaces the explicit `ssl` object if the connection string
// contains sslmode, sslrootcert, sslcert, or sslkey. Remove those parameters
// so the CA certificate configured below is always used.
const databaseUrl = new URL(process.env.DATABASE_URL);
for (const parameter of ["sslmode", "sslrootcert", "sslcert", "sslkey"]) {
  databaseUrl.searchParams.delete(parameter);
}

let ssl = false;

if (process.env.DATABASE_SSL === "true") {
  const caPath = process.env.DATABASE_CA_CERT?.trim();

  if (!caPath) {
    throw new Error(
      "DATABASE_CA_CERT is required when DATABASE_SSL=true. Download the Supabase root certificate and set its path in .env."
    );
  }

  const resolvedCaPath = path.resolve(process.cwd(), caPath);
  let ca;

  try {
    ca = readFileSync(resolvedCaPath, "utf8");
  } catch (error) {
    throw new Error(`Could not read DATABASE_CA_CERT at ${resolvedCaPath}: ${error.message}`);
  }

  if (!ca.includes("-----BEGIN CERTIFICATE-----")) {
    throw new Error(
      `DATABASE_CA_CERT does not look like a PEM certificate: ${resolvedCaPath}`
    );
  }

  // TLS remains encrypted and validates both the trusted CA chain and hostname.
  ssl = {
    ca,
    rejectUnauthorized: true,
  };
}

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  ssl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

export async function initializeDatabase() {
  const schemaPath = path.resolve(__dirname, "../sql/schema.sql");
  const schema = await readFile(schemaPath, "utf8");
  await pool.query(schema);
  console.log("PostgreSQL schema is ready.");
}

export async function closeDatabase() {
  await pool.end();
}
