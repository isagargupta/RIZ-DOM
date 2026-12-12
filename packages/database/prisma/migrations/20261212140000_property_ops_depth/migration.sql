-- RIB-11: media, amenities, unit details, inspections, utilities, deposit ledger

-- AlterTable
ALTER TABLE "Property" ADD COLUMN "description" TEXT,
ADD COLUMN "yearBuilt" INTEGER;

-- AlterTable
ALTER TABLE "PropertyUnit" ADD COLUMN "bedrooms" INTEGER,
ADD COLUMN "bathrooms" INTEGER,
ADD COLUMN "areaSqm" INTEGER,
ADD COLUMN "floorLabel" TEXT;

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "body" TEXT,
ADD COLUMN "bathrooms" INTEGER,
ADD COLUMN "areaSqm" INTEGER,
ADD COLUMN "furnished" BOOLEAN NOT NULL DEFAULT false;

-- CreateEnum
CREATE TYPE "AmenityKind" AS ENUM ('ELEVATOR', 'BALCONY', 'PARKING', 'FURNISHED', 'WASHER', 'DISHWASHER', 'AIR_CONDITIONING', 'INTERNET', 'PETS_ALLOWED', 'STORAGE', 'GARDEN', 'OTHER');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('PHOTO', 'FLOORPLAN', 'OTHER');

-- CreateEnum
CREATE TYPE "InspectionKind" AS ENUM ('CHECK_IN', 'CHECK_OUT', 'ROUTINE', 'SPECIAL');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "UtilityKind" AS ENUM ('ELECTRICITY', 'GAS', 'WATER', 'HEATING', 'INTERNET', 'OTHER');

-- CreateEnum
CREATE TYPE "DepositLedgerEventKind" AS ENUM ('HELD', 'PARTIAL_RELEASE', 'FULL_RELEASE', 'DEDUCTION', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "PropertyMedia" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "listingId" UUID,
    "kind" "MediaKind" NOT NULL DEFAULT 'PHOTO',
    "storageKey" TEXT NOT NULL,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "PropertyMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyAmenity" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "kind" "AmenityKind" NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PropertyAmenity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inspection" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "tenancyId" UUID,
    "kind" "InspectionKind" NOT NULL,
    "status" "InspectionStatus" NOT NULL DEFAULT 'DRAFT',
    "scheduledAt" TIMESTAMPTZ(3),
    "completedAt" TIMESTAMPTZ(3),
    "notes" TEXT,
    "createdByUserId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Inspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InspectionItem" (
    "id" UUID NOT NULL,
    "inspectionId" UUID NOT NULL,
    "area" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InspectionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UtilityMeter" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "unitId" UUID,
    "kind" "UtilityKind" NOT NULL,
    "label" TEXT NOT NULL,
    "unitOfMeasure" TEXT NOT NULL DEFAULT 'kWh',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "UtilityMeter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeterReading" (
    "id" UUID NOT NULL,
    "meterId" UUID NOT NULL,
    "valueMilli" INTEGER NOT NULL,
    "readAt" TIMESTAMPTZ(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeterReading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepositLedgerEvent" (
    "id" UUID NOT NULL,
    "tenancyId" UUID NOT NULL,
    "kind" "DepositLedgerEventKind" NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepositLedgerEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PropertyMedia_propertyId_sortOrder_idx" ON "PropertyMedia"("propertyId", "sortOrder");
CREATE INDEX "PropertyMedia_listingId_idx" ON "PropertyMedia"("listingId");
CREATE UNIQUE INDEX "PropertyAmenity_propertyId_kind_label_key" ON "PropertyAmenity"("propertyId", "kind", "label");
CREATE INDEX "PropertyAmenity_propertyId_idx" ON "PropertyAmenity"("propertyId");
CREATE INDEX "Inspection_propertyId_status_idx" ON "Inspection"("propertyId", "status");
CREATE INDEX "Inspection_tenancyId_idx" ON "Inspection"("tenancyId");
CREATE INDEX "Inspection_scheduledAt_idx" ON "Inspection"("scheduledAt");
CREATE INDEX "InspectionItem_inspectionId_sortOrder_idx" ON "InspectionItem"("inspectionId", "sortOrder");
CREATE INDEX "UtilityMeter_propertyId_kind_idx" ON "UtilityMeter"("propertyId", "kind");
CREATE INDEX "UtilityMeter_unitId_idx" ON "UtilityMeter"("unitId");
CREATE INDEX "MeterReading_meterId_readAt_idx" ON "MeterReading"("meterId", "readAt");
CREATE INDEX "DepositLedgerEvent_tenancyId_occurredAt_idx" ON "DepositLedgerEvent"("tenancyId", "occurredAt");
CREATE INDEX "DepositLedgerEvent_kind_idx" ON "DepositLedgerEvent"("kind");

-- AddForeignKey
ALTER TABLE "PropertyMedia" ADD CONSTRAINT "PropertyMedia_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PropertyMedia" ADD CONSTRAINT "PropertyMedia_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PropertyAmenity" ADD CONSTRAINT "PropertyAmenity_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "Tenancy"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InspectionItem" ADD CONSTRAINT "InspectionItem_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UtilityMeter" ADD CONSTRAINT "UtilityMeter_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UtilityMeter" ADD CONSTRAINT "UtilityMeter_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "PropertyUnit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MeterReading" ADD CONSTRAINT "MeterReading_meterId_fkey" FOREIGN KEY ("meterId") REFERENCES "UtilityMeter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DepositLedgerEvent" ADD CONSTRAINT "DepositLedgerEvent_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "Tenancy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
