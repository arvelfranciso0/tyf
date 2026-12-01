import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().optional(),
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  SESSION_SECRET: z.string().default("dev-only-secret"),
  REVALIDATE_SECRET: z.string().optional(),
  API_DOCS: z.stringbool().optional(),
});

export type Env = z.infer<typeof envSchema>;

/** Reads and validates environment variables once at startup. */
export const env: Env = envSchema.parse({
  ...process.env,
  PORT: process.env.PORT ?? process.env.API_PORT,
});
