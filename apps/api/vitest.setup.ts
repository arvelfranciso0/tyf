// Loads the root .env so database tests can reach the local Postgres; CI sets real env vars instead.
try {
  process.loadEnvFile("../../.env");
} catch {}
