-- CreateEnum
CREATE TYPE "MaintenanceCategory" AS ENUM ('PLUMBING', 'ELECTRICAL', 'HVAC', 'APPLIANCES', 'GENERAL', 'STRUCTURAL', 'OTHER');

-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('NONE', 'REQUESTED', 'SUBMITTED', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EscalationKind" AS ENUM ('EMERGENCY', 'OVERDUE', 'MANUAL');

-- AlterTable
ALTER TABLE "MaintenanceTicket"
  ADD COLUMN "reportedByUserId" UUID,
  ADD COLUMN "category" "MaintenanceCategory" NOT NULL DEFAULT 'GENERAL',
  ADD COLUMN "escalatedAt" TIMESTAMPTZ(3),
  ADD COLUMN "tenantConfirmedAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "MaintenanceJob"
  ADD COLUMN "notes" TEXT,
  ADD COLUMN "quotationAmountMinor" INTEGER,
  ADD COLUMN "quotationCurrency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
  ADD COLUMN "quotationStatus" "QuotationStatus" NOT NULL DEFAULT 'NONE',
  ADD COLUMN "quotationNotes" TEXT;

-- CreateTable
CREATE TABLE "MaintenanceTimelineEvent" (
    "id" UUID NOT NULL,
    "ticketId" UUID NOT NULL,
    "actorUserId" UUID,
    "kind" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaintenanceTimelineEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaintenanceEscalation" (
    "id" UUID NOT NULL,
    "ticketId" UUID NOT NULL,
    "kind" "EscalationKind" NOT NULL DEFAULT 'EMERGENCY',
    "reason" TEXT NOT NULL,
    "createdByUserId" UUID,
    "queueJobId" TEXT,
    "acknowledgedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaintenanceEscalation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MaintenanceTicket_category_idx" ON "MaintenanceTicket"("category");

-- CreateIndex
CREATE INDEX "MaintenanceTicket_reportedByUserId_idx" ON "MaintenanceTicket"("reportedByUserId");

-- CreateIndex
CREATE INDEX "MaintenanceJob_ticketId_idx" ON "MaintenanceJob"("ticketId");

-- CreateIndex
CREATE INDEX "MaintenanceJob_scheduledAt_idx" ON "MaintenanceJob"("scheduledAt");

-- CreateIndex
CREATE INDEX "MaintenanceTimelineEvent_ticketId_createdAt_idx" ON "MaintenanceTimelineEvent"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "MaintenanceEscalation_ticketId_idx" ON "MaintenanceEscalation"("ticketId");

-- CreateIndex
CREATE INDEX "MaintenanceEscalation_kind_createdAt_idx" ON "MaintenanceEscalation"("kind", "createdAt");

-- AddForeignKey
ALTER TABLE "MaintenanceTicket" ADD CONSTRAINT "MaintenanceTicket_reportedByUserId_fkey" FOREIGN KEY ("reportedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceTimelineEvent" ADD CONSTRAINT "MaintenanceTimelineEvent_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "MaintenanceTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceTimelineEvent" ADD CONSTRAINT "MaintenanceTimelineEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceEscalation" ADD CONSTRAINT "MaintenanceEscalation_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "MaintenanceTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceEscalation" ADD CONSTRAINT "MaintenanceEscalation_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
