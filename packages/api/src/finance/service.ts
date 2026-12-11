import { hasPermission, type SessionPayload } from "@rizdom/auth";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import {
  confirmPaymentSchema,
  createPaymentIntentSchema,
  generateLandlordStatementSchema,
  issueRentInvoiceSchema,
  recordExpenseSchema,
  recordManagementFeeSchema,
  reverseLedgerEntrySchema,
} from "@rizdom/validation";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";
import { createProviderPayment } from "./providers";

const log = createLogger({ service: "finance" });

const ACCOUNT_NAMES = {
  RENT_COLLECTION: "Rent collection (PLN)",
  COMPANY_REVENUE: "RIZDOM company revenue (PLN)",
  LANDLORD_PAYABLE: "Landlord payable (PLN)",
  DEPOSIT_LIABILITY: "Deposit liability (PLN)",
  EXPENSE: "Property expenses (PLN)",
} as const;

type Tx = Parameters<Parameters<typeof withRlsContext>[2]>[0];

type LedgerAccounts = Record<keyof typeof ACCOUNT_NAMES, { id: string; kind: string }>;

async function ensureLedgerAccounts(tx: Tx): Promise<LedgerAccounts> {
  const kinds = Object.keys(ACCOUNT_NAMES) as Array<keyof typeof ACCOUNT_NAMES>;
  const accounts = {} as LedgerAccounts;
  for (const kind of kinds) {
    const existing = await tx.ledgerAccount.findFirst({
      where: { kind, currency: "PLN", name: ACCOUNT_NAMES[kind] },
    });
    if (existing) {
      accounts[kind] = existing;
      continue;
    }
    const created = await tx.ledgerAccount.create({
      data: { kind, currency: "PLN", name: ACCOUNT_NAMES[kind] },
    });
    accounts[kind] = created;
  }
  return accounts;
}

function assertFinanceRead(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "finance.read") && !hasPermission(actor.roles, "finance.write")) {
    throw new ForbiddenError();
  }
}

function assertStaffFinanceWrite(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "finance.write")) {
    throw new ForbiddenError();
  }
}

async function ownedLandlordProfileId(tx: Tx, userId: string) {
  const profile = await tx.landlordProfile.findFirst({
    where: { userId, deletedAt: null },
    select: { id: true },
  });
  return profile?.id ?? null;
}

async function tenantOwnsInvoice(tx: Tx, userId: string, invoiceId: string) {
  const invoice = await tx.rentInvoice.findFirst({
    where: {
      id: invoiceId,
      deletedAt: null,
      tenancy: {
        deletedAt: null,
        tenants: { some: { tenant: { userId, deletedAt: null } } },
      },
    },
  });
  return invoice;
}

export async function ensureFinanceChartOfAccounts(actor: SessionPayload) {
  assertStaffFinanceWrite(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => ensureLedgerAccounts(tx));
}

export async function issueRentInvoice(actor: SessionPayload, input: unknown) {
  assertStaffFinanceWrite(actor);
  const parsed = issueRentInvoiceSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Rent invoice payload is invalid.");
  if (parsed.data.periodEnd < parsed.data.periodStart) {
    throw new ValidationError("periodEnd must be on or after periodStart.");
  }

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const tenancy = await tx.tenancy.findFirst({
      where: { id: parsed.data.tenancyId, deletedAt: null },
    });
    if (!tenancy) throw new NotFoundError("Tenancy not found.");
    if (tenancy.status !== "ACTIVE" && tenancy.status !== "NOTICE_GIVEN") {
      throw new ValidationError("Invoices require an active or notice-given tenancy.");
    }

    const amountMinor = parsed.data.amountMinor ?? tenancy.rentAmountMinor;
    const dueAt =
      parsed.data.dueAt ??
      new Date(parsed.data.periodStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const issue = parsed.data.issue !== false;

    const invoice = await tx.rentInvoice.create({
      data: {
        tenancyId: tenancy.id,
        propertyId: tenancy.propertyId,
        periodStart: parsed.data.periodStart,
        periodEnd: parsed.data.periodEnd,
        amountMinor,
        currency: tenancy.currency,
        status: issue ? "ISSUED" : "DRAFT",
        dueAt,
        issuedAt: issue ? new Date() : null,
      },
      include: { property: true, tenancy: true },
    });
    log.info("rent invoice created", { invoiceId: invoice.id, status: invoice.status });
    return invoice;
  });
}

export async function listInvoicesForStaff(actor: SessionPayload) {
  assertFinanceRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.rentInvoice.findMany({
      where: { deletedAt: null },
      include: {
        property: true,
        tenancy: true,
        payments: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { dueAt: "desc" },
    }),
  );
}

export async function listInvoicesForTenant(actor: SessionPayload) {
  if (!actor.roles.includes("TENANT") && !hasPermission(actor.roles, "finance.read")) {
    throw new ForbiddenError();
  }
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.rentInvoice.findMany({
      where: {
        deletedAt: null,
        status: { not: "DRAFT" },
        tenancy: {
          deletedAt: null,
          tenants: { some: { tenant: { userId: actor.userId } } },
        },
      },
      include: {
        property: true,
        payments: { orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: { dueAt: "desc" },
    }),
  );
}

export async function createPaymentIntentForInvoice(actor: SessionPayload, input: unknown) {
  const parsed = createPaymentIntentSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Payment intent payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const invoice = await tx.rentInvoice.findFirst({
      where: { id: parsed.data.invoiceId, deletedAt: null },
      include: { property: true },
    });
    if (!invoice) throw new NotFoundError("Invoice not found.");

    const isTenant = Boolean(await tenantOwnsInvoice(tx, actor.userId, invoice.id));
    const isStaff = hasPermission(actor.roles, "finance.write") || hasPermission(actor.roles, "finance.read");
    if (!isTenant && !isStaff) throw new ForbiddenError();

    if (!["ISSUED", "PARTIALLY_PAID", "OVERDUE"].includes(invoice.status)) {
      throw new ValidationError("Only open invoices can accept payments.");
    }

    const remaining = invoice.amountMinor - invoice.paidAmountMinor;
    if (remaining <= 0) throw new ValidationError("Invoice is already fully allocated.");

    const providerResult = await createProviderPayment({
      invoiceId: invoice.id,
      amountMinor: remaining,
      currency: invoice.currency,
      description: `Rent ${invoice.property.name}`,
    });

    const intent = await tx.paymentIntent.create({
      data: {
        invoiceId: invoice.id,
        provider: providerResult.provider,
        providerRef: providerResult.providerRef,
        amountMinor: remaining,
        currency: invoice.currency,
        status: providerResult.status,
        redirectUrl: providerResult.redirectUrl,
      },
    });

    log.info("payment intent created", {
      intentId: intent.id,
      provider: intent.provider,
      invoiceId: invoice.id,
    });
    return intent;
  });
}

/**
 * Confirm a payment. Accepts mock_server / webhook / provider_callback sources only.
 * A browser cannot pass a "paid: true" flag — confirmation is always a server action.
 */
export async function confirmPaymentIntent(actor: SessionPayload | null, input: unknown) {
  const parsed = confirmPaymentSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Payment confirmation payload is invalid.");

  // Webhooks may be unauthenticated; mock_server and staff callbacks require an actor with finance.write
  // or the owning tenant (mock confirm only for their own intent).
  const prisma = getPrisma();
  const userId = actor?.userId ?? "00000000-0000-4000-8000-000000000001";

  return withRlsContext(prisma, userId, async (tx) => {
    const intent = await tx.paymentIntent.findUnique({
      where: { providerRef: parsed.data.providerRef },
      include: { invoice: true },
    });
    if (!intent) throw new NotFoundError("Payment intent not found.");
    if (intent.status === "SUCCEEDED") return intent;
    if (intent.status === "CANCELLED" || intent.status === "FAILED") {
      throw new ValidationError("Payment intent is closed.");
    }

    if (parsed.data.source === "mock_server") {
      if (intent.provider !== "MOCK") {
        throw new ValidationError("mock_server confirmation is only valid for MOCK intents.");
      }
      if (!actor) throw new ForbiddenError("Mock confirmation requires a signed-in actor.");
      const owns = await tenantOwnsInvoice(tx, actor.userId, intent.invoiceId);
      const staff = hasPermission(actor.roles, "finance.write");
      if (!owns && !staff) throw new ForbiddenError();
    }

    if (parsed.data.source === "webhook" || parsed.data.source === "provider_callback") {
      // Real webhooks would verify signatures here. Until wired, staff with finance.write may record.
      if (!actor || !hasPermission(actor.roles, "finance.write")) {
        throw new ForbiddenError("Provider confirmation requires finance.write until webhooks are wired.");
      }
    }

    const accounts = await ensureLedgerAccounts(tx);
    const invoice = intent.invoice;

    const rentEntry = await tx.ledgerEntry.create({
      data: {
        accountId: accounts.RENT_COLLECTION.id,
        amountMinor: intent.amountMinor,
        currency: intent.currency,
        status: "POSTED",
        reference: intent.providerRef,
        memo: "Rent collection confirmed by provider path",
        propertyId: invoice.propertyId,
        tenancyId: invoice.tenancyId,
        invoiceId: invoice.id,
        occurredAt: new Date(),
      },
    });

    // Landlord payable increases with collected rent (landlord funds ≠ company revenue).
    await tx.ledgerEntry.create({
      data: {
        accountId: accounts.LANDLORD_PAYABLE.id,
        amountMinor: intent.amountMinor,
        currency: intent.currency,
        status: "POSTED",
        reference: intent.providerRef,
        memo: "Landlord payable from rent collection",
        propertyId: invoice.propertyId,
        tenancyId: invoice.tenancyId,
        invoiceId: invoice.id,
        occurredAt: new Date(),
      },
    });

    const paidAmountMinor = invoice.paidAmountMinor + intent.amountMinor;
    const status =
      paidAmountMinor >= invoice.amountMinor
        ? "PAID"
        : paidAmountMinor > 0
          ? "PARTIALLY_PAID"
          : invoice.status;

    await tx.rentInvoice.update({
      where: { id: invoice.id },
      data: { paidAmountMinor, status },
    });

    const updated = await tx.paymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "SUCCEEDED",
        confirmationSource: parsed.data.source,
        confirmedAt: new Date(),
        confirmedByUserId: actor?.userId ?? null,
      },
      include: { invoice: true },
    });

    log.info("payment confirmed", {
      intentId: updated.id,
      source: parsed.data.source,
      rentEntryId: rentEntry.id,
      invoiceStatus: status,
    });
    return updated;
  });
}

export async function reverseLedgerEntry(actor: SessionPayload, input: unknown) {
  assertStaffFinanceWrite(actor);
  const parsed = reverseLedgerEntrySchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Reversal payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const entry = await tx.ledgerEntry.findUnique({ where: { id: parsed.data.entryId } });
    if (!entry) throw new NotFoundError("Ledger entry not found.");
    if (entry.status === "REVERSED") throw new ValidationError("Entry already reversed.");
    if (entry.reversalOfId) throw new ValidationError("Cannot reverse a reversal entry.");

    const existingReversal = await tx.ledgerEntry.findFirst({
      where: { reversalOfId: entry.id },
    });
    if (existingReversal) throw new ValidationError("Entry already has a reversal.");

    const reversal = await tx.ledgerEntry.create({
      data: {
        accountId: entry.accountId,
        amountMinor: -entry.amountMinor,
        currency: entry.currency,
        status: "POSTED",
        reference: entry.reference,
        memo: parsed.data.memo ?? `Reversal of ${entry.id}`,
        propertyId: entry.propertyId,
        tenancyId: entry.tenancyId,
        invoiceId: entry.invoiceId,
        reversalOfId: entry.id,
        occurredAt: new Date(),
      },
    });

    await tx.ledgerEntry.update({
      where: { id: entry.id },
      data: { status: "REVERSED" },
    });

    log.info("ledger entry reversed", { entryId: entry.id, reversalId: reversal.id });
    return reversal;
  });
}

export async function recordManagementFee(actor: SessionPayload, input: unknown) {
  assertStaffFinanceWrite(actor);
  const parsed = recordManagementFeeSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Management fee payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const property = await tx.property.findFirst({
      where: { id: parsed.data.propertyId, deletedAt: null },
    });
    if (!property) throw new NotFoundError("Property not found.");

    const accounts = await ensureLedgerAccounts(tx);
    const revenueEntry = await tx.ledgerEntry.create({
      data: {
        accountId: accounts.COMPANY_REVENUE.id,
        amountMinor: parsed.data.amountMinor,
        currency: parsed.data.currency,
        status: "POSTED",
        reference: `mgmt-fee:${property.id}`,
        memo: parsed.data.description,
        propertyId: property.id,
        occurredAt: new Date(),
      },
    });

    // Reduce landlord payable by the fee amount (company revenue, not landlord funds).
    await tx.ledgerEntry.create({
      data: {
        accountId: accounts.LANDLORD_PAYABLE.id,
        amountMinor: -parsed.data.amountMinor,
        currency: parsed.data.currency,
        status: "POSTED",
        reference: `mgmt-fee:${property.id}`,
        memo: "Management fee deduction from landlord payable",
        propertyId: property.id,
        occurredAt: new Date(),
      },
    });

    const fee = await tx.managementFeeCharge.create({
      data: {
        propertyId: property.id,
        landlordProfileId: parsed.data.landlordProfileId,
        periodStart: parsed.data.periodStart,
        periodEnd: parsed.data.periodEnd,
        amountMinor: parsed.data.amountMinor,
        currency: parsed.data.currency,
        description: parsed.data.description,
        ledgerEntryId: revenueEntry.id,
      },
      include: { property: true },
    });

    log.info("management fee recorded", { feeId: fee.id, revenueEntryId: revenueEntry.id });
    return fee;
  });
}

export async function recordPropertyExpense(actor: SessionPayload, input: unknown) {
  assertStaffFinanceWrite(actor);
  const parsed = recordExpenseSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Expense payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const property = await tx.property.findFirst({
      where: { id: parsed.data.propertyId, deletedAt: null },
    });
    if (!property) throw new NotFoundError("Property not found.");

    const post = parsed.data.post !== false;
    let ledgerEntryId: string | undefined;
    if (post) {
      const accounts = await ensureLedgerAccounts(tx);
      const entry = await tx.ledgerEntry.create({
        data: {
          accountId: accounts.EXPENSE.id,
          amountMinor: parsed.data.amountMinor,
          currency: parsed.data.currency,
          status: "POSTED",
          reference: `expense:${property.id}`,
          memo: parsed.data.description,
          propertyId: property.id,
          occurredAt: parsed.data.occurredAt ?? new Date(),
        },
      });
      ledgerEntryId = entry.id;
      await tx.ledgerEntry.create({
        data: {
          accountId: accounts.LANDLORD_PAYABLE.id,
          amountMinor: -parsed.data.amountMinor,
          currency: parsed.data.currency,
          status: "POSTED",
          reference: `expense:${property.id}`,
          memo: "Expense charged against landlord payable",
          propertyId: property.id,
          occurredAt: parsed.data.occurredAt ?? new Date(),
        },
      });
    }

    const expense = await tx.propertyExpense.create({
      data: {
        propertyId: property.id,
        amountMinor: parsed.data.amountMinor,
        currency: parsed.data.currency,
        category: parsed.data.category,
        description: parsed.data.description,
        status: post ? "POSTED" : "DRAFT",
        occurredAt: parsed.data.occurredAt ?? new Date(),
        ledgerEntryId,
      },
      include: { property: true },
    });
    log.info("property expense recorded", { expenseId: expense.id, status: expense.status });
    return expense;
  });
}

export async function generateLandlordStatement(actor: SessionPayload, input: unknown) {
  assertStaffFinanceWrite(actor);
  const parsed = generateLandlordStatementSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Statement payload is invalid.");
  if (parsed.data.periodEnd < parsed.data.periodStart) {
    throw new ValidationError("periodEnd must be on or after periodStart.");
  }

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const landlord = await tx.landlordProfile.findFirst({
      where: { id: parsed.data.landlordProfileId, deletedAt: null },
    });
    if (!landlord) throw new NotFoundError("Landlord profile not found.");

    const ownerships = await tx.propertyOwnership.findMany({
      where: { landlordProfileId: landlord.id, deletedAt: null },
      select: { propertyId: true },
    });
    const propertyIds = ownerships.map((row) => row.propertyId);

    const paidInvoices = await tx.rentInvoice.findMany({
      where: {
        deletedAt: null,
        propertyId: { in: propertyIds },
        status: { in: ["PAID", "PARTIALLY_PAID"] },
        issuedAt: { gte: parsed.data.periodStart, lte: parsed.data.periodEnd },
      },
      include: { property: true },
    });

    const fees = await tx.managementFeeCharge.findMany({
      where: {
        deletedAt: null,
        OR: [
          { landlordProfileId: landlord.id },
          { propertyId: { in: propertyIds } },
        ],
        periodStart: { gte: parsed.data.periodStart },
        periodEnd: { lte: parsed.data.periodEnd },
      },
      include: { property: true },
    });

    const expenses = await tx.propertyExpense.findMany({
      where: {
        deletedAt: null,
        propertyId: { in: propertyIds },
        status: "POSTED",
        occurredAt: { gte: parsed.data.periodStart, lte: parsed.data.periodEnd },
      },
      include: { property: true },
    });

    const totalRentMinor = paidInvoices.reduce((sum, row) => sum + row.paidAmountMinor, 0);
    const totalFeesMinor = fees.reduce((sum, row) => sum + row.amountMinor, 0);
    const totalExpensesMinor = expenses.reduce((sum, row) => sum + row.amountMinor, 0);
    const netPayableMinor = totalRentMinor - totalFeesMinor - totalExpensesMinor;

    const issue = parsed.data.issue !== false;
    const statement = await tx.landlordStatement.create({
      data: {
        landlordProfileId: landlord.id,
        periodStart: parsed.data.periodStart,
        periodEnd: parsed.data.periodEnd,
        status: issue ? "ISSUED" : "DRAFT",
        currency: "PLN",
        totalRentMinor,
        totalFeesMinor,
        totalExpensesMinor,
        netPayableMinor,
        issuedAt: issue ? new Date() : null,
        lines: {
          create: [
            ...paidInvoices.map((invoice) => ({
              kind: "RENT_COLLECTION" as const,
              amountMinor: invoice.paidAmountMinor,
              description: `Rent collected — ${invoice.property.name}`,
              reference: invoice.id,
            })),
            ...fees.map((fee) => ({
              kind: "MANAGEMENT_FEE" as const,
              amountMinor: -fee.amountMinor,
              description: fee.description,
              reference: fee.id,
            })),
            ...expenses.map((expense) => ({
              kind: "EXPENSE" as const,
              amountMinor: -expense.amountMinor,
              description: `${expense.category}: ${expense.description}`,
              reference: expense.id,
            })),
          ],
        },
      },
      include: { lines: true, landlord: { include: { user: true } } },
    });

    log.info("landlord statement generated", {
      statementId: statement.id,
      netPayableMinor: statement.netPayableMinor,
    });

    if (issue && statement.landlord.userId) {
      const periodLabel = `${parsed.data.periodStart.toISOString().slice(0, 10)} → ${parsed.data.periodEnd.toISOString().slice(0, 10)}`;
      try {
        const { notifyLandlordStatementReady } = await import("../notifications/service");
        await notifyLandlordStatementReady({
          statementId: statement.id,
          landlordUserId: statement.landlord.userId,
          periodLabel,
        });
      } catch (error) {
        log.warn("statement notification enqueue failed", {
          statementId: statement.id,
          message: error instanceof Error ? error.message : "unknown",
        });
      }
    }

    return statement;
  });
}

export async function listStatementsForLandlord(actor: SessionPayload) {
  if (!actor.roles.includes("LANDLORD") && !hasPermission(actor.roles, "finance.read")) {
    throw new ForbiddenError();
  }
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    if (hasPermission(actor.roles, "finance.write") || actor.roles.includes("FINANCE_MANAGER")) {
      return tx.landlordStatement.findMany({
        where: { deletedAt: null },
        include: { lines: true, landlord: { include: { user: true } } },
        orderBy: { periodStart: "desc" },
      });
    }
    const profileId = await ownedLandlordProfileId(tx, actor.userId);
    if (!profileId) return [];
    return tx.landlordStatement.findMany({
      where: { deletedAt: null, landlordProfileId: profileId, status: "ISSUED" },
      include: { lines: true },
      orderBy: { periodStart: "desc" },
    });
  });
}

export async function listLandlordIncomeSummary(actor: SessionPayload) {
  if (!actor.roles.includes("LANDLORD") && !hasPermission(actor.roles, "finance.read")) {
    throw new ForbiddenError();
  }
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const profileId = await ownedLandlordProfileId(tx, actor.userId);
    if (!profileId && !hasPermission(actor.roles, "finance.write")) {
      return { statements: [], openPayableMinor: 0, currency: "PLN" as const };
    }

    const where = profileId
      ? { deletedAt: null, landlordProfileId: profileId, status: "ISSUED" as const }
      : { deletedAt: null, status: "ISSUED" as const };

    const statements = await tx.landlordStatement.findMany({
      where,
      include: { lines: true },
      orderBy: { periodStart: "desc" },
      take: 12,
    });
    const openPayableMinor = statements.reduce((sum, row) => sum + row.netPayableMinor, 0);
    return { statements, openPayableMinor, currency: "PLN" as const };
  });
}

export async function listFinanceOverviewForStaff(actor: SessionPayload) {
  assertFinanceRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const accounts = await ensureLedgerAccounts(tx);
    const [invoices, fees, expenses, statements, ledger] = await Promise.all([
      tx.rentInvoice.findMany({
        where: { deletedAt: null },
        include: { property: true, payments: true },
        orderBy: { dueAt: "desc" },
        take: 50,
      }),
      tx.managementFeeCharge.findMany({
        where: { deletedAt: null },
        include: { property: true },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      tx.propertyExpense.findMany({
        where: { deletedAt: null },
        include: { property: true },
        orderBy: { occurredAt: "desc" },
        take: 50,
      }),
      tx.landlordStatement.findMany({
        where: { deletedAt: null },
        include: { landlord: { include: { user: true } }, lines: true },
        orderBy: { periodStart: "desc" },
        take: 20,
      }),
      tx.ledgerEntry.findMany({
        where: { status: "POSTED" },
        include: { account: true },
        orderBy: { occurredAt: "desc" },
        take: 40,
      }),
    ]);

    return {
      accounts: Object.values(accounts),
      invoices,
      fees,
      expenses,
      statements,
      ledger,
    };
  });
}

export async function listTenanciesForFinance(actor: SessionPayload) {
  assertFinanceRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.tenancy.findMany({
      where: { deletedAt: null, status: { in: ["ACTIVE", "NOTICE_GIVEN"] } },
      include: { property: true, tenants: { include: { tenant: { include: { user: true } } } } },
      orderBy: { updatedAt: "desc" },
    }),
  );
}

export async function listLandlordsForFinance(actor: SessionPayload) {
  assertFinanceRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.landlordProfile.findMany({
      where: { deletedAt: null },
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
  );
}

export async function listPropertiesForFinance(actor: SessionPayload) {
  assertFinanceRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.property.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
    }),
  );
}
