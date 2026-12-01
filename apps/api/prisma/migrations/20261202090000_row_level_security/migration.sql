-- Row-level security. The API runs every query as the restricted role "tyf_app" (SET LOCAL ROLE)
-- with app.user_role / app.user_id / app.ticket_code set per transaction by withDb() in src/lib/db.ts.
-- Roles: PUBLIC (not logged in), AUTH (login lookup), ADMIN, LEADER, EDITOR.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tyf_app') THEN
    CREATE ROLE tyf_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
END $$;
GRANT tyf_app TO CURRENT_USER;

CREATE OR REPLACE FUNCTION app_role() RETURNS text LANGUAGE sql STABLE AS
$$ SELECT coalesce(nullif(current_setting('app.user_role', true), ''), 'PUBLIC') $$;
CREATE OR REPLACE FUNCTION app_user_id() RETURNS text LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('app.user_id', true), '') $$;
CREATE OR REPLACE FUNCTION app_ticket_code() RETURNS text LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('app.ticket_code', true), '') $$;

GRANT USAGE ON SCHEMA public TO tyf_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO tyf_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tyf_app;
REVOKE ALL ON "_prisma_migrations", "session" FROM tyf_app;
REVOKE UPDATE, DELETE ON "AuditLog" FROM tyf_app;

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Event" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Link" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Registration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Post" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Media" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Transaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Testimony" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SiteSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;

-- User: own row, login lookup, admin manages
CREATE POLICY user_self_read ON "User" FOR SELECT USING (id = app_user_id());
CREATE POLICY user_auth_read ON "User" FOR SELECT USING (app_role() = 'AUTH');
CREATE POLICY user_auth_update ON "User" FOR UPDATE USING (app_role() = 'AUTH') WITH CHECK (app_role() = 'AUTH');
CREATE POLICY user_admin ON "User" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');

-- Event: published for everyone, drafts for staff, admin writes
CREATE POLICY event_read ON "Event" FOR SELECT
  USING (status = 'PUBLISHED' OR app_role() IN ('ADMIN', 'LEADER', 'EDITOR'));
CREATE POLICY event_admin ON "Event" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');

-- Post: published for everyone, editors and admin write
CREATE POLICY post_read ON "Post" FOR SELECT
  USING (status = 'PUBLISHED' OR app_role() IN ('ADMIN', 'LEADER', 'EDITOR'));
CREATE POLICY post_write ON "Post"
  USING (app_role() IN ('ADMIN', 'EDITOR')) WITH CHECK (app_role() IN ('ADMIN', 'EDITOR'));

-- Link: visible when its event or post is visible; editors only on posts
CREATE POLICY link_read ON "Link" FOR SELECT USING (
  EXISTS (SELECT 1 FROM "Event" e WHERE e.id = "Link"."eventId")
  OR EXISTS (SELECT 1 FROM "Post" p WHERE p.id = "Link"."postId"));
CREATE POLICY link_admin ON "Link" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');
CREATE POLICY link_editor ON "Link"
  USING (app_role() = 'EDITOR' AND "postId" IS NOT NULL)
  WITH CHECK (app_role() = 'EDITOR' AND "postId" IS NOT NULL);

-- Media: public files for everyone, private (receipts) admin only
CREATE POLICY media_read ON "Media" FOR SELECT USING (NOT "isPrivate" OR app_role() = 'ADMIN');
CREATE POLICY media_admin ON "Media" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');
CREATE POLICY media_editor ON "Media"
  USING (app_role() = 'EDITOR' AND NOT "isPrivate")
  WITH CHECK (app_role() = 'EDITOR' AND NOT "isPrivate");

-- Registration: personal data for door staff only; the public can register and read their own ticket
CREATE POLICY reg_staff_read ON "Registration" FOR SELECT USING (app_role() IN ('ADMIN', 'LEADER'));
CREATE POLICY reg_staff_insert ON "Registration" FOR INSERT WITH CHECK (app_role() IN ('ADMIN', 'LEADER'));
CREATE POLICY reg_staff_update ON "Registration" FOR UPDATE
  USING (app_role() IN ('ADMIN', 'LEADER')) WITH CHECK (app_role() IN ('ADMIN', 'LEADER'));
CREATE POLICY reg_admin_delete ON "Registration" FOR DELETE USING (app_role() = 'ADMIN');
CREATE POLICY reg_public_insert ON "Registration" FOR INSERT WITH CHECK (
  app_role() = 'PUBLIC' AND source = 'ONLINE' AND "checkedInAt" IS NULL AND status IN ('PENDING', 'CONFIRMED'));
CREATE POLICY reg_ticket_read ON "Registration" FOR SELECT USING (code = app_ticket_code());

-- Finance: admin only; leaders may add and see the registration income they record
CREATE POLICY category_read ON "Category" FOR SELECT USING (app_role() IN ('ADMIN', 'LEADER'));
CREATE POLICY category_admin ON "Category" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');
CREATE POLICY tx_admin ON "Transaction" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');
CREATE POLICY tx_leader_insert ON "Transaction" FOR INSERT WITH CHECK (
  app_role() = 'LEADER' AND type = 'INCOME' AND "registrationId" IS NOT NULL AND "createdById" = app_user_id());
CREATE POLICY tx_leader_read ON "Transaction" FOR SELECT USING (
  app_role() = 'LEADER' AND "registrationId" IS NOT NULL AND "createdById" = app_user_id());

-- Messages: anyone can send, admin reads
CREATE POLICY message_insert ON "Message" FOR INSERT WITH CHECK (true);
CREATE POLICY message_admin ON "Message" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');

-- Testimonies and settings: public read of approved content, admin writes
CREATE POLICY testimony_read ON "Testimony" FOR SELECT
  USING (("isPublished" AND permission) OR app_role() = 'ADMIN');
CREATE POLICY testimony_admin ON "Testimony" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');
CREATE POLICY setting_read ON "SiteSetting" FOR SELECT USING (true);
CREATE POLICY setting_admin ON "SiteSetting" USING (app_role() = 'ADMIN') WITH CHECK (app_role() = 'ADMIN');

-- Audit log: staff append their own entries, admin reads, nobody edits or deletes
CREATE POLICY audit_insert ON "AuditLog" FOR INSERT
  WITH CHECK (app_role() IN ('ADMIN', 'LEADER', 'EDITOR') AND "userId" = app_user_id());
CREATE POLICY audit_read ON "AuditLog" FOR SELECT USING (app_role() = 'ADMIN');
