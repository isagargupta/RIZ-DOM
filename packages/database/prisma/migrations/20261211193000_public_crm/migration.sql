-- Phase 3: public listings + CRM lead/viewing fields.
-- Listing publish is independent of confirmed rental/tenancy.

CREATE TYPE "ViewingStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- Existing Listing rows (if any) need headline/summary before NOT NULL.
ALTER TABLE "Listing" ADD COLUMN "headline" TEXT;
ALTER TABLE "Listing" ADD COLUMN "summary" TEXT;
ALTER TABLE "Listing" ADD COLUMN "bedrooms" INTEGER;

UPDATE "Listing"
SET
  "headline" = COALESCE("headline", 'Listing'),
  "summary" = COALESCE("summary", 'Listing summary pending staff review.');

ALTER TABLE "Listing" ALTER COLUMN "headline" SET NOT NULL;
ALTER TABLE "Listing" ALTER COLUMN "summary" SET NOT NULL;

CREATE INDEX "Listing_publishedAt_idx" ON "Listing"("publishedAt");

ALTER TABLE "Lead" ADD COLUMN "phone" TEXT;
ALTER TABLE "Lead" ADD COLUMN "message" TEXT;
ALTER TABLE "Lead" ADD COLUMN "preferredCity" TEXT;
ALTER TABLE "Lead" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'PUBLIC_ENQUIRY';

UPDATE "Lead" SET "message" = COALESCE("message", '');
ALTER TABLE "Lead" ALTER COLUMN "message" SET NOT NULL;

CREATE INDEX "Lead_listingId_idx" ON "Lead"("listingId");

CREATE TABLE "ViewingAppointment" (
    "id" UUID NOT NULL,
    "leadId" UUID NOT NULL,
    "listingId" UUID,
    "propertyId" UUID,
    "status" "ViewingStatus" NOT NULL DEFAULT 'REQUESTED',
    "preferredAt" TIMESTAMPTZ(3),
    "scheduledAt" TIMESTAMPTZ(3),
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ViewingAppointment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ViewingAppointment_leadId_idx" ON "ViewingAppointment"("leadId");
CREATE INDEX "ViewingAppointment_listingId_idx" ON "ViewingAppointment"("listingId");
CREATE INDEX "ViewingAppointment_status_idx" ON "ViewingAppointment"("status");
CREATE INDEX "ViewingAppointment_scheduledAt_idx" ON "ViewingAppointment"("scheduledAt");

ALTER TABLE "ViewingAppointment" ADD CONSTRAINT "ViewingAppointment_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ViewingAppointment" ADD CONSTRAINT "ViewingAppointment_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
