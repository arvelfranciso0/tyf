-- CreateEnum
CREATE TYPE "LinkKind" AS ENUM ('PODCAST', 'LIVESTREAM', 'VIDEO', 'FACEBOOK', 'OTHER');

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "requiresRegistration" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "batchId" TEXT;

-- CreateTable
CREATE TABLE "Link" (
    "id" TEXT NOT NULL,
    "kind" "LinkKind" NOT NULL DEFAULT 'OTHER',
    "label" TEXT,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "eventId" TEXT,
    "postId" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Link_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Link_eventId_sortOrder_idx" ON "Link"("eventId", "sortOrder");

-- CreateIndex
CREATE INDEX "Link_postId_sortOrder_idx" ON "Link"("postId", "sortOrder");

-- CreateIndex
CREATE INDEX "Transaction_batchId_idx" ON "Transaction"("batchId");

-- AddForeignKey
ALTER TABLE "Link" ADD CONSTRAINT "Link_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Link" ADD CONSTRAINT "Link_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A link belongs to exactly one event or one post
ALTER TABLE "Link" ADD CONSTRAINT "Link_event_xor_post_check" CHECK (num_nonnulls("eventId", "postId") = 1);
