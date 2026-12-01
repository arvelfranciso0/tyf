import type { Prisma } from "../generated/prisma/client.ts";
import { getPrisma } from "./prisma";

export const DB_ROLES = ["PUBLIC", "AUTH", "ADMIN", "LEADER", "EDITOR"] as const;
export type DbRole = (typeof DB_ROLES)[number];

/** Who is making the request; row-level security policies read these values. */
export type Actor = {
  role: DbRole;
  userId?: string;
  ticketCode?: string;
};

export type Tx = Prisma.TransactionClient;

export const PUBLIC_ACTOR: Actor = { role: "PUBLIC" };

/** Runs `fn` in one transaction as the restricted `tyf_app` role, with RLS settings for `actor`. */
export async function withDb<T>(actor: Actor, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return getPrisma().$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET LOCAL ROLE tyf_app");
    await tx.$executeRaw`SELECT
      set_config('app.user_role', ${actor.role}, true),
      set_config('app.user_id', ${actor.userId ?? ""}, true),
      set_config('app.ticket_code', ${actor.ticketCode ?? ""}, true)`;
    return fn(tx);
  });
}
