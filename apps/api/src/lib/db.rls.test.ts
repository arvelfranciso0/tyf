import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Actor, withDb } from "./db";
import { getPrisma } from "./prisma";

/** True when the test database is reachable; CI must always have one. */
async function databaseReady(): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  try {
    await getPrisma().$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const ready = await databaseReady();
if (!ready && process.env.CI) throw new Error("CI must provide a database for row-level security tests");

const id = `rls${Date.now().toString(36)}`;
const ids = {
  admin: `${id}-admin`,
  leader: `${id}-leader`,
  editor: `${id}-editor`,
  published: `${id}-ev-pub`,
  draft: `${id}-ev-draft`,
  post: `${id}-post`,
  registration: `${id}-reg`,
  category: "",
};
const suffix = id.slice(-3).toUpperCase();
/** Test ticket codes: the first letter differs per purpose, so they can never collide. */
const codes = { seeded: `TYF-S${suffix}`, publicTicket: `TYF-P${suffix}`, paid: `TYF-X${suffix}` };

const ADMIN: Actor = { role: "ADMIN", userId: ids.admin };
const LEADER: Actor = { role: "LEADER", userId: ids.leader };
const EDITOR: Actor = { role: "EDITOR", userId: ids.editor };
const PUBLIC: Actor = { role: "PUBLIC" };

const owner = () => getPrisma();
const registrationData = () => ({
  eventId: ids.published,
  name: "Test Youth",
  payment: "FREE" as const,
  consentAt: new Date(),
});

/** Runs fn as actor and returns "denied" when Postgres rejects it for row-level security. */
async function attempt<T>(actor: Actor, fn: Parameters<typeof withDb<T>>[1]): Promise<T | "denied"> {
  try {
    return await withDb(actor, fn);
  } catch (err) {
    if (/row-level security|permission denied/i.test(String(err))) return "denied";
    throw err;
  }
}

describe.skipIf(!ready)("row-level security", () => {
  beforeAll(async () => {
    const db = owner();
    await db.user.createMany({
      data: [
        { id: ids.admin, name: "Admin", email: `${ids.admin}@test.local`, passwordHash: "x", role: "ADMIN" },
        {
          id: ids.leader,
          name: "Leader",
          email: `${ids.leader}@test.local`,
          passwordHash: "x",
          role: "LEADER",
        },
        {
          id: ids.editor,
          name: "Editor",
          email: `${ids.editor}@test.local`,
          passwordHash: "x",
          role: "EDITOR",
        },
      ],
    });
    const base = { description: "d", location: "Toledo City", startsAt: new Date(), createdById: ids.admin };
    await db.event.createMany({
      data: [
        { ...base, id: ids.published, slug: ids.published, title: "Published", status: "PUBLISHED" },
        { ...base, id: ids.draft, slug: ids.draft, title: "Draft", status: "DRAFT" },
      ],
    });
    await db.post.create({
      data: {
        id: ids.post,
        slug: ids.post,
        title: "Draft post",
        excerpt: "e",
        body: {},
        authorId: ids.editor,
      },
    });
    await db.registration.create({
      data: { ...registrationData(), id: ids.registration, code: codes.seeded },
    });
    const category = await db.category.upsert({
      where: { name_type: { name: "Registration", type: "INCOME" } },
      update: {},
      create: { name: "Registration", type: "INCOME" },
    });
    ids.category = category.id;
    await db.transaction.create({
      data: {
        date: new Date(),
        type: "INCOME",
        amountCents: 15000,
        description: `${id} admin income`,
        categoryId: category.id,
        createdById: ids.admin,
      },
    });
  });

  afterAll(async () => {
    const db = owner();
    const users = [ids.admin, ids.leader, ids.editor];
    await db.auditLog.deleteMany({ where: { userId: { in: users } } });
    await db.transaction.deleteMany({ where: { createdById: { in: users } } });
    await db.link.deleteMany({
      where: { OR: [{ eventId: { startsWith: id } }, { postId: { startsWith: id } }] },
    });
    await db.registration.deleteMany({ where: { eventId: { startsWith: id } } });
    await db.message.deleteMany({ where: { email: { endsWith: `${id}.test.local` } } });
    await db.post.deleteMany({ where: { authorId: { in: users } } });
    await db.event.deleteMany({ where: { id: { startsWith: id } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
  });

  describe("events and posts", () => {
    it("shows the public only published events", async () => {
      const slugs = await withDb(PUBLIC, (tx) => tx.event.findMany({ where: { id: { startsWith: id } } }));
      expect(slugs.map((e) => e.id)).toEqual([ids.published]);
    });

    it("shows drafts to staff", async () => {
      for (const actor of [ADMIN, LEADER, EDITOR]) {
        const count = await withDb(actor, (tx) => tx.event.count({ where: { id: { startsWith: id } } }));
        expect(count).toBe(2);
      }
    });

    it("lets only admins change events", async () => {
      const update = (tx: Parameters<Parameters<typeof withDb>[1]>[0]) =>
        tx.event.updateMany({ where: { id: ids.draft }, data: { title: "Changed" } });
      expect(await attempt(EDITOR, update)).toEqual({ count: 0 });
      expect(await attempt(ADMIN, update)).toEqual({ count: 1 });
    });

    it("lets editors add links to posts but not to events", async () => {
      const onPost = await attempt(EDITOR, (tx) =>
        tx.link.createMany({ data: [{ url: "https://youtu.be/x", postId: ids.post }] }),
      );
      const onEvent = await attempt(EDITOR, (tx) =>
        tx.link.createMany({ data: [{ url: "https://youtu.be/x", eventId: ids.published }] }),
      );
      expect(onPost).toEqual({ count: 1 });
      expect(onEvent).toBe("denied");
    });

    it("rejects a link with no event or post", async () => {
      await expect(
        withDb(ADMIN, (tx) => tx.link.createMany({ data: [{ url: "https://youtu.be/x" }] })),
      ).rejects.toThrow(/Link_event_xor_post_check/);
    });
  });

  describe("registrations", () => {
    it("hides registrations from the public and editors", async () => {
      for (const actor of [PUBLIC, EDITOR]) {
        const count = await withDb(actor, (tx) =>
          tx.registration.count({ where: { eventId: ids.published } }),
        );
        expect(count).toBe(0);
      }
    });

    it("shows registrations to door leaders and admins", async () => {
      for (const actor of [LEADER, ADMIN]) {
        const count = await withDb(actor, (tx) =>
          tx.registration.count({ where: { eventId: ids.published } }),
        );
        expect(count).toBeGreaterThanOrEqual(1);
      }
    });

    it("lets the public register and read back only their own ticket", async () => {
      const ticket = codes.publicTicket;
      const created = await withDb({ role: "PUBLIC", ticketCode: ticket }, (tx) =>
        tx.registration.create({ data: { ...registrationData(), code: ticket } }),
      );
      expect(created.code).toBe(ticket);
      const others = await withDb({ role: "PUBLIC", ticketCode: ticket }, (tx) =>
        tx.registration.findMany({ where: { eventId: ids.published } }),
      );
      expect(others.map((r) => r.code)).toEqual([ticket]);
    });

    it("stops the public from creating a paid or checked-in registration", async () => {
      const result = await attempt(PUBLIC, (tx) =>
        tx.registration.createMany({
          data: [{ ...registrationData(), code: codes.paid, status: "PAID" }],
        }),
      );
      expect(result).toBe("denied");
    });
  });

  describe("finance", () => {
    it("shows transactions only to admins", async () => {
      const where = { description: { startsWith: id } };
      expect(await withDb(PUBLIC, (tx) => tx.transaction.count({ where }))).toBe(0);
      expect(await withDb(EDITOR, (tx) => tx.transaction.count({ where }))).toBe(0);
      expect(await withDb(LEADER, (tx) => tx.transaction.count({ where }))).toBe(0);
      expect(await withDb(ADMIN, (tx) => tx.transaction.count({ where }))).toBe(1);
    });

    it("lets a leader record registration income and see only that", async () => {
      const income = await withDb(LEADER, (tx) =>
        tx.transaction.create({
          data: {
            date: new Date(),
            type: "INCOME",
            amountCents: 15000,
            description: `${id} walk-in`,
            categoryId: ids.category,
            registrationId: ids.registration,
            createdById: ids.leader,
          },
        }),
      );
      expect(income.registrationId).toBe(ids.registration);
      const expense = await attempt(LEADER, (tx) =>
        tx.transaction.createMany({
          data: [
            {
              date: new Date(),
              type: "EXPENSE",
              amountCents: 100,
              description: `${id} expense`,
              categoryId: ids.category,
              createdById: ids.leader,
            },
          ],
        }),
      );
      expect(expense).toBe("denied");
    });

    it("does not leak the admin role to the next request on the same connection", async () => {
      await withDb(ADMIN, (tx) => tx.transaction.count());
      const count = await withDb(PUBLIC, (tx) =>
        tx.transaction.count({ where: { description: { startsWith: id } } }),
      );
      expect(count).toBe(0);
    });
  });

  describe("messages, audit log and users", () => {
    it("lets anyone send a message but only admins read them", async () => {
      const email = `someone@${id}.test.local`;
      await withDb(PUBLIC, (tx) => tx.message.createMany({ data: [{ name: "A", email, body: "Hi" }] }));
      expect(await withDb(LEADER, (tx) => tx.message.count({ where: { email } }))).toBe(0);
      expect(await withDb(ADMIN, (tx) => tx.message.count({ where: { email } }))).toBe(1);
    });

    it("keeps the audit log append-only", async () => {
      await withDb(LEADER, (tx) =>
        tx.auditLog.createMany({
          data: [{ userId: ids.leader, action: "test", entity: "Test", entityId: id }],
        }),
      );
      const forged = await attempt(LEADER, (tx) =>
        tx.auditLog.createMany({
          data: [{ userId: ids.admin, action: "test", entity: "Test", entityId: id }],
        }),
      );
      expect(forged).toBe("denied");
      const edit = await attempt(ADMIN, (tx) =>
        tx.auditLog.updateMany({ where: { entityId: id }, data: { action: "changed" } }),
      );
      expect(edit).toBe("denied");
    });

    it("lets users see only their own account, and login look up any", async () => {
      const seen = await withDb(LEADER, (tx) => tx.user.findMany({ where: { id: { startsWith: id } } }));
      expect(seen.map((u) => u.id)).toEqual([ids.leader]);
      const found = await withDb({ role: "AUTH" }, (tx) =>
        tx.user.findUnique({ where: { email: `${ids.admin}@test.local` } }),
      );
      expect(found?.id).toBe(ids.admin);
    });
  });

  it("has row-level security on every table the API can reach", async () => {
    const rows = await owner().$queryRaw<{ table: string; rls: boolean; granted: boolean }[]>`
      SELECT c.relname AS table, c.relrowsecurity AS rls,
             has_table_privilege('tyf_app', c.oid, 'SELECT') AS granted
      FROM pg_class c
      WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'`;
    const unprotected = rows.filter((r) => r.granted && !r.rls).map((r) => r.table);
    expect(unprotected, "add RLS policies for these tables in a migration").toEqual([]);
  });
});
