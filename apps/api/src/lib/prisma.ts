import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env";
import { PrismaClient } from "../generated/prisma/client.ts";

let client: PrismaClient | undefined;

/** Returns the shared Prisma client, creating it on first use. */
export function getPrisma(): PrismaClient {
  if (!client) {
    if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    client = new PrismaClient({ adapter: new PrismaPg(env.DATABASE_URL) });
  }
  return client;
}
