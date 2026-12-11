-- Phase 5: rent invoices, payment intents, fees, expenses, landlord statements, ledger enrichment.

CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'VOID', 'OVERDUE');
CREATE TYPE "PaymentProviderKind" AS ENUM ('MOCK', 'PRZELEWY24', 'PAYU', 'STRIPE');
CREATE TYPE "PaymentIntentStatus" AS ENUM ('CREATED', 'AWAITING_PROVIDER', 'SUCCEEDED', 'FAILED', 'CANCELLED');
CREATE TYPE "ExpenseStatus" AS ENUM ('DRAFT', 'POSTED', 'REVERSED');
CREATE TYPE "StatementStatus" AS ENUM ('DRAFT', 'ISSUED');
CREATE TYPE "StatementLineKind" AS ENUM ('RENT_COLLECTION', 'MANAGEMENT_FEE', 'EXPENSE', 'ADJUSTMENT');

ALTER TABLE "LedgerAccount" ADD CONSTRAINT "LedgerAccount_kind_currency_name_key" UNIQUE ("kind", "currency", "name");

ALTER TABLE "LedgerEntry" ADD COLUMN "memo" TEXT;
ALTER TABLE "LedgerEntry" ADD COLUMN "propertyId" UUID;
ALTER TABLE "LedgerEntry" ADD COLUMN "tenancyId" UUID;
ALTER TABLE "LedgerEntry" ADD COLUMN "invoiceId" UUID;

CREATE INDEX "LedgerEntry_invoiceId_idx" ON "LedgerEntry"("invoiceId");
CREATE INDEX "LedgerEntry_propertyId_idx" ON "LedgerEntry"("propertyId");

CREATE TABLE "RentInvoice" (
    "id" UUID NOT NULL,
    "tenancyId" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "paidAmountMinor" INTEGER NOT NULL DEFAULT 0,
    "currency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "dueAt" TIMESTAMPTZ(3) NOT NULL,
    "issuedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "RentInvoice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RentInvoice_tenancyId_status_idx" ON "RentInvoice"("tenancyId", "status");
CREATE INDEX "RentInvoice_propertyId_idx" ON "RentInvoice"("propertyId");
CREATE INDEX "RentInvoice_dueAt_idx" ON "RentInvoice"("dueAt");
CREATE INDEX "RentInvoice_status_idx" ON "RentInvoice"("status");

ALTER TABLE "RentInvoice" ADD CONSTRAINT "RentInvoice_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "Tenancy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RentInvoice" ADD CONSTRAINT "RentInvoice_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "RentInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "PaymentIntent" (
    "id" UUID NOT NULL,
    "invoiceId" UUID NOT NULL,
    "provider" "PaymentProviderKind" NOT NULL,
    "providerRef" TEXT NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
    "status" "PaymentIntentStatus" NOT NULL DEFAULT 'CREATED',
    "redirectUrl" TEXT,
    "confirmationSource" TEXT,
    "confirmedAt" TIMESTAMPTZ(3),
    "confirmedByUserId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PaymentIntent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PaymentIntent_providerRef_key" ON "PaymentIntent"("providerRef");
CREATE INDEX "PaymentIntent_invoiceId_status_idx" ON "PaymentIntent"("invoiceId", "status");
CREATE INDEX "PaymentIntent_provider_status_idx" ON "PaymentIntent"("provider", "status");

ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "RentInvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_confirmedByUserId_fkey" FOREIGN KEY ("confirmedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ManagementFeeCharge" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "landlordProfileId" UUID,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
    "description" TEXT NOT NULL,
    "ledgerEntryId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ManagementFeeCharge_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ManagementFeeCharge_propertyId_idx" ON "ManagementFeeCharge"("propertyId");
CREATE INDEX "ManagementFeeCharge_landlordProfileId_idx" ON "ManagementFeeCharge"("landlordProfileId");

ALTER TABLE "ManagementFeeCharge" ADD CONSTRAINT "ManagementFeeCharge_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ManagementFeeCharge" ADD CONSTRAINT "ManagementFeeCharge_landlordProfileId_fkey" FOREIGN KEY ("landlordProfileId") REFERENCES "LandlordProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ManagementFeeCharge" ADD CONSTRAINT "ManagementFeeCharge_ledgerEntryId_fkey" FOREIGN KEY ("ledgerEntryId") REFERENCES "LedgerEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "PropertyExpense" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ExpenseStatus" NOT NULL DEFAULT 'DRAFT',
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "ledgerEntryId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "PropertyExpense_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PropertyExpense_propertyId_status_idx" ON "PropertyExpense"("propertyId", "status");
CREATE INDEX "PropertyExpense_occurredAt_idx" ON "PropertyExpense"("occurredAt");

ALTER TABLE "PropertyExpense" ADD CONSTRAINT "PropertyExpense_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PropertyExpense" ADD CONSTRAINT "PropertyExpense_ledgerEntryId_fkey" FOREIGN KEY ("ledgerEntryId") REFERENCES "LedgerEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "LandlordStatement" (
    "id" UUID NOT NULL,
    "landlordProfileId" UUID NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "status" "StatementStatus" NOT NULL DEFAULT 'DRAFT',
    "currency" "CurrencyCode" NOT NULL DEFAULT 'PLN',
    "totalRentMinor" INTEGER NOT NULL DEFAULT 0,
    "totalFeesMinor" INTEGER NOT NULL DEFAULT 0,
    "totalExpensesMinor" INTEGER NOT NULL DEFAULT 0,
    "netPayableMinor" INTEGER NOT NULL DEFAULT 0,
    "issuedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "LandlordStatement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LandlordStatement_landlordProfileId_periodStart_idx" ON "LandlordStatement"("landlordProfileId", "periodStart");
CREATE INDEX "LandlordStatement_status_idx" ON "LandlordStatement"("status");

ALTER TABLE "LandlordStatement" ADD CONSTRAINT "LandlordStatement_landlordProfileId_fkey" FOREIGN KEY ("landlordProfileId") REFERENCES "LandlordProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "LandlordStatementLine" (
    "id" UUID NOT NULL,
    "statementId" UUID NOT NULL,
    "kind" "StatementLineKind" NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "reference" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LandlordStatementLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LandlordStatementLine_statementId_idx" ON "LandlordStatementLine"("statementId");

ALTER TABLE "LandlordStatementLine" ADD CONSTRAINT "LandlordStatementLine_statementId_fkey" FOREIGN KEY ("statementId") REFERENCES "LandlordStatement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
