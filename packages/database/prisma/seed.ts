/**
 * DEVELOPMENT SEED ONLY.
 *
 * This script writes clearly marked development fixtures.
 * It refuses to run unless RIZDOM_ALLOW_DEV_SEED=true and NODE_ENV is not production.
 * User ids match packages/auth development identities so portal sign-in can see related records.
 */
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const IDS = {
  landlord: "00000000-0000-4000-8000-000000000008",
  tenant: "00000000-0000-4000-8000-000000000009",
  contractor: "00000000-0000-4000-8000-000000000010",
  propertyManager: "00000000-0000-4000-8000-000000000004",
  admin: "00000000-0000-4000-8000-000000000002",
} as const;

async function ensureUser(input: {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  staffCode?: string;
  landlordLegalName?: string;
  asTenant?: boolean;
  contractorCompany?: string;
  contractorTrade?: string;
}) {
  const byEmail = await prisma.user.findUnique({
    where: { email: input.email },
    include: { landlordProfile: true },
  });
  if (byEmail && byEmail.id !== input.id) {
    if (byEmail.landlordProfile) {
      await prisma.propertyOwnership.deleteMany({
        where: { landlordProfileId: byEmail.landlordProfile.id },
      });
    }
    await prisma.propertyManagementAssignment.deleteMany({
      where: { managerUserId: byEmail.id },
    });
    await prisma.document.deleteMany({ where: { uploadedById: byEmail.id } });
    await prisma.auditLog.deleteMany({ where: { actorId: byEmail.id } });
    await prisma.user.delete({ where: { id: byEmail.id } });
  }

  const user = await prisma.user.upsert({
    where: { id: input.id },
    update: {
      email: input.email,
      displayName: input.displayName,
      status: "ACTIVE",
      deletedAt: null,
    },
    create: {
      id: input.id,
      email: input.email,
      displayName: input.displayName,
      locale: "pl",
      status: "ACTIVE",
    },
  });

  await prisma.roleAssignment.upsert({
    where: { userId_role: { userId: user.id, role: input.role } },
    update: { revokedAt: null },
    create: { userId: user.id, role: input.role },
  });

  if (input.staffCode) {
    await prisma.staffProfile.upsert({
      where: { userId: user.id },
      update: { employeeCode: input.staffCode, deletedAt: null },
      create: { userId: user.id, employeeCode: input.staffCode },
    });
  }

  if (input.landlordLegalName) {
    await prisma.landlordProfile.upsert({
      where: { userId: user.id },
      update: { legalName: input.landlordLegalName, deletedAt: null },
      create: { userId: user.id, legalName: input.landlordLegalName },
    });
  }

  if (input.asTenant) {
    await prisma.tenantProfile.upsert({
      where: { userId: user.id },
      update: { deletedAt: null },
      create: { userId: user.id },
    });
  }

  if (input.contractorCompany) {
    await prisma.contractorProfile.upsert({
      where: { userId: user.id },
      update: {
        companyName: input.contractorCompany,
        trade: input.contractorTrade ?? null,
        deletedAt: null,
      },
      create: {
        userId: user.id,
        companyName: input.contractorCompany,
        trade: input.contractorTrade ?? null,
      },
    });
  }

  return prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    include: { landlordProfile: true, tenantProfile: true, contractorProfile: true },
  });
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production" || process.env.RIZDOM_ALLOW_DEV_SEED !== "true") {
    throw new Error(
      "Development seed refused. Set RIZDOM_ALLOW_DEV_SEED=true outside production to load marked fixtures.",
    );
  }

  const landlord = await ensureUser({
    id: IDS.landlord,
    email: "dev.landlord@rizdom.local",
    displayName: "[DEV SEED] Landlord",
    role: Role.LANDLORD,
    landlordLegalName: "[DEV SEED] Przykładowy właściciel",
  });

  const manager = await ensureUser({
    id: IDS.propertyManager,
    email: "dev.pm@rizdom.local",
    displayName: "[DEV SEED] Property Manager",
    role: Role.PROPERTY_MANAGER,
    staffCode: "DEV-PM-001",
  });

  await ensureUser({
    id: IDS.admin,
    email: "dev.admin@rizdom.local",
    displayName: "[DEV SEED] Admin",
    role: Role.ADMIN,
    staffCode: "DEV-ADMIN-001",
  });

  const tenant = await ensureUser({
    id: IDS.tenant,
    email: "dev.tenant@rizdom.local",
    displayName: "[DEV SEED] Tenant",
    role: Role.TENANT,
    asTenant: true,
  });

  const contractor = await ensureUser({
    id: IDS.contractor,
    email: "dev.contractor@rizdom.local",
    displayName: "[DEV SEED] Contractor",
    role: Role.CONTRACTOR,
    contractorCompany: "[DEV SEED] Hydraulik Warszawa",
    contractorTrade: "PLUMBING",
  });

  let property = await prisma.property.findFirst({
    where: { name: "[DEV SEED] Mieszkanie testowe" },
  });

  if (!property) {
    property = await prisma.property.create({
      data: {
        name: "[DEV SEED] Mieszkanie testowe",
        addressLine1: "ul. Przykładowa 1",
        postalCode: "00-001",
        city: "Warszawa",
        country: "PL",
        timezone: "Europe/Warsaw",
        availability: "MARKETING",
        managementStatus: "ACTIVE",
        yearBuilt: 2012,
        description:
          "[DEV SEED] Dwupokojowe mieszkanie na Mokotowie z balkonem i spokojnym dziedzińcem. Oferta testowa — nie jest to produkcyjny najem.",
      },
    });
  } else {
    property = await prisma.property.update({
      where: { id: property.id },
      data: {
        availability: "MARKETING",
        managementStatus: "ACTIVE",
        yearBuilt: 2012,
        description:
          "[DEV SEED] Dwupokojowe mieszkanie na Mokotowie z balkonem i spokojnym dziedzińcem. Oferta testowa — nie jest to produkcyjny najem.",
        deletedAt: null,
      },
    });
  }

  let unit = await prisma.propertyUnit.findFirst({
    where: { propertyId: property.id, label: "M1" },
  });
  if (!unit) {
    unit = await prisma.propertyUnit.create({
      data: {
        propertyId: property.id,
        label: "M1",
        bedrooms: 2,
        bathrooms: 1,
        areaSqm: 48,
        floorLabel: "3",
      },
    });
  } else {
    unit = await prisma.propertyUnit.update({
      where: { id: unit.id },
      data: { bedrooms: 2, bathrooms: 1, areaSqm: 48, floorLabel: "3", deletedAt: null },
    });
  }

  if (landlord.landlordProfile) {
    const ownership = await prisma.propertyOwnership.findFirst({
      where: {
        propertyId: property.id,
        landlordProfileId: landlord.landlordProfile.id,
      },
    });
    if (!ownership) {
      await prisma.propertyOwnership.create({
        data: {
          propertyId: property.id,
          landlordProfileId: landlord.landlordProfile.id,
          shareBasisPoints: 10000,
          isPrimary: true,
          startsOn: new Date("2026-01-01"),
        },
      });
    }
  }

  const management = await prisma.propertyManagementAssignment.findFirst({
    where: { propertyId: property.id, managerUserId: manager.id, endsAt: null },
  });
  if (!management) {
    await prisma.propertyManagementAssignment.create({
      data: {
        propertyId: property.id,
        managerUserId: manager.id,
        agreementRef: "DEV-SEED-ONLY",
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    });
  }

  const document = await prisma.document.findFirst({
    where: { propertyId: property.id, title: "[DEV SEED] Umowa zarządzania" },
  });
  if (!document) {
    await prisma.document.create({
      data: {
        propertyId: property.id,
        uploadedById: manager.id,
        kind: "OTHER",
        title: "[DEV SEED] Umowa zarządzania",
        storageKey: "dev-seed/management-agreement.pdf",
      },
    });
  }

  const listingSlug = "dev-seed-warszawa-m1";
  let listing = await prisma.listing.findUnique({ where: { slug: listingSlug } });
  if (!listing) {
    listing = await prisma.listing.create({
      data: {
        propertyId: property.id,
        slug: listingSlug,
        headline: "[DEV SEED] Mieszkanie testowe — Warszawa",
        summary:
          "[DEV SEED] Jasne, funkcjonalne 2 pokoje blisko metra. Publikacja oferty nie oznacza potwierdzonego najmu.",
        body: "[DEV SEED] Salon z aneksem, sypialnia, łazienka z prysznicem, balkon od strony dziedzińca. Czynsz administracyjny osobno. To rekord seeda — nie produkcyjny kontrakt.",
        rentAmountMinor: 450000,
        currency: "PLN",
        bedrooms: 2,
        bathrooms: 1,
        areaSqm: 48,
        furnished: true,
        publishedAt: new Date("2026-12-01T10:00:00.000Z"),
      },
    });
  } else {
    listing = await prisma.listing.update({
      where: { id: listing.id },
      data: {
        propertyId: property.id,
        headline: "[DEV SEED] Mieszkanie testowe — Warszawa",
        summary:
          "[DEV SEED] Jasne, funkcjonalne 2 pokoje blisko metra. Publikacja oferty nie oznacza potwierdzonego najmu.",
        body: "[DEV SEED] Salon z aneksem, sypialnia, łazienka z prysznicem, balkon od strony dziedzińca. Czynsz administracyjny osobno. To rekord seeda — nie produkcyjny kontrakt.",
        rentAmountMinor: 450000,
        currency: "PLN",
        bedrooms: 2,
        bathrooms: 1,
        areaSqm: 48,
        furnished: true,
        publishedAt: new Date("2026-12-01T10:00:00.000Z"),
        deletedAt: null,
      },
    });
  }

  const amenityKinds = ["ELEVATOR", "BALCONY", "WASHER", "INTERNET", "FURNISHED"] as const;
  for (const kind of amenityKinds) {
    const existingAmenity = await prisma.propertyAmenity.findFirst({
      where: { propertyId: property.id, kind, label: "" },
    });
    if (!existingAmenity) {
      await prisma.propertyAmenity.create({
        data: { propertyId: property.id, kind, label: "" },
      });
    }
  }

  const mediaSeeds = [
    {
      storageKey: "dev-seed/warszawa-m1-salon.jpg",
      altText: "[DEV SEED] Salon — placeholder metadanych (brak CDN)",
      sortOrder: 0,
    },
    {
      storageKey: "dev-seed/warszawa-m1-kuchnia.jpg",
      altText: "[DEV SEED] Aneks kuchenny — placeholder metadanych (brak CDN)",
      sortOrder: 1,
    },
    {
      storageKey: "dev-seed/warszawa-m1-plan.png",
      altText: "[DEV SEED] Rzut mieszkania — placeholder metadanych (brak CDN)",
      sortOrder: 2,
      kind: "FLOORPLAN" as const,
    },
  ];
  for (const media of mediaSeeds) {
    const existingMedia = await prisma.propertyMedia.findFirst({
      where: { propertyId: property.id, storageKey: media.storageKey },
    });
    if (!existingMedia) {
      await prisma.propertyMedia.create({
        data: {
          propertyId: property.id,
          listingId: listing.id,
          kind: media.kind ?? "PHOTO",
          storageKey: media.storageKey,
          altText: media.altText,
          sortOrder: media.sortOrder,
        },
      });
    }
  }

  let tenancy = await prisma.tenancy.findFirst({
    where: {
      propertyId: property.id,
      tenants: { some: { tenant: { userId: tenant.id } } },
    },
  });
  if (!tenancy && tenant.tenantProfile) {
    tenancy = await prisma.tenancy.create({
      data: {
        propertyId: property.id,
        unitId: unit.id,
        status: "ACTIVE",
        startsOn: new Date("2026-01-01"),
        rentAmountMinor: 450000,
        currency: "PLN",
        depositAmountMinor: 450000,
        tenants: {
          create: {
            tenantProfileId: tenant.tenantProfile.id,
            isPrimary: true,
          },
        },
      },
    });
  } else if (tenancy && unit) {
    tenancy = await prisma.tenancy.update({
      where: { id: tenancy.id },
      data: { unitId: unit.id },
    });
  }

  const announcement = await prisma.announcement.findFirst({
    where: { title: "[DEV SEED] Komunikat portalowy" },
  });
  if (!announcement) {
    await prisma.announcement.create({
      data: {
        title: "[DEV SEED] Komunikat portalowy",
        body: "[DEV SEED] Ogłoszenie dla portali właściciela i najemcy. Nie jest to potwierdzenie płatności ani naprawy.",
        audience: "ALL_PORTALS",
        authorId: IDS.admin,
        publishedAt: new Date("2026-12-01T09:00:00.000Z"),
      },
    });
  }

  const ledgerKinds = [
    { kind: "RENT_COLLECTION" as const, name: "Rent collection (PLN)" },
    { kind: "COMPANY_REVENUE" as const, name: "RIZDOM company revenue (PLN)" },
    { kind: "LANDLORD_PAYABLE" as const, name: "Landlord payable (PLN)" },
    { kind: "DEPOSIT_LIABILITY" as const, name: "Deposit liability (PLN)" },
    { kind: "EXPENSE" as const, name: "Property expenses (PLN)" },
  ];
  for (const account of ledgerKinds) {
    const existing = await prisma.ledgerAccount.findFirst({
      where: { kind: account.kind, currency: "PLN", name: account.name },
    });
    if (!existing) {
      await prisma.ledgerAccount.create({
        data: { kind: account.kind, currency: "PLN", name: account.name },
      });
    }
  }

  let rentInvoiceId: string | undefined;
  if (tenancy) {
    let invoice = await prisma.rentInvoice.findFirst({
      where: {
        tenancyId: tenancy.id,
        periodStart: new Date("2026-12-01"),
        periodEnd: new Date("2026-12-31"),
      },
    });
    if (!invoice) {
      invoice = await prisma.rentInvoice.create({
        data: {
          tenancyId: tenancy.id,
          propertyId: property.id,
          periodStart: new Date("2026-12-01"),
          periodEnd: new Date("2026-12-31"),
          amountMinor: tenancy.rentAmountMinor,
          currency: tenancy.currency,
          status: "ISSUED",
          dueAt: new Date("2026-12-07T00:00:00.000Z"),
          issuedAt: new Date("2026-12-01T08:00:00.000Z"),
        },
      });
    }
    rentInvoiceId = invoice.id;

    const fee = await prisma.managementFeeCharge.findFirst({
      where: {
        propertyId: property.id,
        description: "[DEV SEED] Opłata za zarządzanie — grudzień",
      },
    });
    if (!fee) {
      await prisma.managementFeeCharge.create({
        data: {
          propertyId: property.id,
          landlordProfileId: landlord.landlordProfile?.id,
          periodStart: new Date("2026-12-01"),
          periodEnd: new Date("2026-12-31"),
          amountMinor: 45000,
          currency: "PLN",
          description: "[DEV SEED] Opłata za zarządzanie — grudzień",
        },
      });
    }
  }

  let ticketId: string | undefined;
  if (tenancy && contractor.contractorProfile) {
    let ticket = await prisma.maintenanceTicket.findFirst({
      where: {
        propertyId: property.id,
        title: "[DEV SEED] Cieknąca rura pod zlewem",
      },
    });
    if (!ticket) {
      ticket = await prisma.maintenanceTicket.create({
        data: {
          propertyId: property.id,
          tenancyId: tenancy.id,
          reportedByUserId: IDS.tenant,
          title: "[DEV SEED] Cieknąca rura pod zlewem",
          description:
            "[DEV SEED] Woda zbiera się pod zlewem kuchennym. Zgłoszenie testowe — nie jest to produkcyjna awaria.",
          category: "PLUMBING",
          priority: "HIGH",
          status: "ASSIGNED",
          timeline: {
            create: [
              {
                actorUserId: IDS.tenant,
                kind: "created",
                message: "Ticket opened (PLUMBING, HIGH).",
              },
              {
                actorUserId: IDS.admin,
                kind: "triaged",
                message: "Triaged as PLUMBING / HIGH.",
              },
              {
                actorUserId: IDS.admin,
                kind: "assigned",
                message: "Assigned to [DEV SEED] Hydraulik Warszawa.",
              },
            ],
          },
          jobs: {
            create: {
              contractorProfileId: contractor.contractorProfile.id,
              scheduledAt: new Date("2026-12-12T09:00:00.000Z"),
              quotationStatus: "REQUESTED",
              notes: "[DEV SEED] Prefer morning visit",
            },
          },
        },
      });
    }
    ticketId = ticket.id;

    const emergency = await prisma.maintenanceTicket.findFirst({
      where: {
        propertyId: property.id,
        title: "[DEV SEED] Brak prądu w salonie",
      },
    });
    if (!emergency) {
      await prisma.maintenanceTicket.create({
        data: {
          propertyId: property.id,
          tenancyId: tenancy.id,
          reportedByUserId: IDS.tenant,
          title: "[DEV SEED] Brak prądu w salonie",
          description:
            "[DEV SEED] Awaryjne zgłoszenie elektryczne do testów eskalacji. Nie oznacza realnej przerwy w dostawie.",
          category: "ELECTRICAL",
          priority: "EMERGENCY",
          status: "OPEN",
          escalatedAt: new Date("2026-12-11T18:00:00.000Z"),
          timeline: {
            create: [
              {
                actorUserId: IDS.tenant,
                kind: "created",
                message: "Ticket opened (ELECTRICAL, EMERGENCY).",
              },
              {
                actorUserId: IDS.tenant,
                kind: "escalation",
                message: "Escalation (EMERGENCY): Emergency priority on ticket create",
              },
            ],
          },
          escalations: {
            create: {
              kind: "EMERGENCY",
              reason: "Emergency priority on ticket create",
              createdByUserId: IDS.tenant,
              queueJobId: null,
            },
          },
        },
      });
    }
  }

  if (tenancy) {
    const held = await prisma.depositLedgerEvent.findFirst({
      where: { tenancyId: tenancy.id, kind: "HELD" },
    });
    if (!held) {
      await prisma.depositLedgerEvent.create({
        data: {
          tenancyId: tenancy.id,
          kind: "HELD",
          amountMinor: tenancy.depositAmountMinor,
          currency: tenancy.currency,
          occurredAt: new Date("2026-01-01T10:00:00.000Z"),
          notes: "[DEV SEED] Kaucja przyjęta na start najmu. Nie jest to potwierdzenie wypłaty.",
        },
      });
    }

    let inspection = await prisma.inspection.findFirst({
      where: {
        propertyId: property.id,
        tenancyId: tenancy.id,
        kind: "CHECK_IN",
      },
    });
    if (!inspection) {
      inspection = await prisma.inspection.create({
        data: {
          propertyId: property.id,
          tenancyId: tenancy.id,
          kind: "CHECK_IN",
          status: "COMPLETED",
          scheduledAt: new Date("2026-01-01T09:00:00.000Z"),
          completedAt: new Date("2026-01-01T10:30:00.000Z"),
          notes: "[DEV SEED] Protokół zdawczo-odbiorczy — dane testowe.",
          createdByUserId: IDS.propertyManager,
          items: {
            create: [
              {
                area: "Salon",
                condition: "Dobry",
                notes: "[DEV SEED] Ściany bez uszkodzeń",
                sortOrder: 0,
              },
              {
                area: "Łazienka",
                condition: "Dobry",
                notes: "[DEV SEED] Armatura sprawna",
                sortOrder: 1,
              },
              {
                area: "Balkon",
                condition: "Do obserwacji",
                notes: "[DEV SEED] Drobne ślady korozji na balustradzie",
                sortOrder: 2,
              },
            ],
          },
        },
      });
    }
  }

  let electricMeter = await prisma.utilityMeter.findFirst({
    where: { propertyId: property.id, kind: "ELECTRICITY", label: "[DEV SEED] Licznik prądu M1" },
  });
  if (!electricMeter) {
    electricMeter = await prisma.utilityMeter.create({
      data: {
        propertyId: property.id,
        unitId: unit.id,
        kind: "ELECTRICITY",
        label: "[DEV SEED] Licznik prądu M1",
        unitOfMeasure: "kWh",
      },
    });
  }
  const reading = await prisma.meterReading.findFirst({
    where: { meterId: electricMeter.id, notes: "[DEV SEED] Odczyt startowy" },
  });
  if (!reading) {
    await prisma.meterReading.create({
      data: {
        meterId: electricMeter.id,
        valueMilli: 12_450_000,
        readAt: new Date("2026-01-01T10:00:00.000Z"),
        notes: "[DEV SEED] Odczyt startowy",
      },
    });
  }

  let krakow = await prisma.property.findFirst({
    where: { name: "[DEV SEED] Kawalerka Kazimierz" },
  });
  if (!krakow) {
    krakow = await prisma.property.create({
      data: {
        name: "[DEV SEED] Kawalerka Kazimierz",
        addressLine1: "ul. Szeroka 8",
        postalCode: "31-053",
        city: "Kraków",
        country: "PL",
        timezone: "Europe/Warsaw",
        availability: "MARKETING",
        managementStatus: "ACTIVE",
        yearBuilt: 2008,
        description:
          "[DEV SEED] Kompaktowa kawalerka na Kazimierzu. Rekord seeda — nie produkcyjny najem.",
      },
    });
    await prisma.propertyAmenity.createMany({
      data: [
        { propertyId: krakow.id, kind: "INTERNET", label: "" },
        { propertyId: krakow.id, kind: "WASHER", label: "" },
        { propertyId: krakow.id, kind: "PETS_ALLOWED", label: "" },
      ],
    });
    const krakowListing = await prisma.listing.create({
      data: {
        propertyId: krakow.id,
        slug: "dev-seed-krakow-studio",
        headline: "[DEV SEED] Kawalerka — Kraków Kazimierz",
        summary:
          "[DEV SEED] Studio z aneksem, blisko Plant. Publikacja oferty nie oznacza potwierdzonego najmu.",
        body: "[DEV SEED] Idealna na start w Krakowie. Meble podstawowe. Seed deweloperski.",
        rentAmountMinor: 320000,
        currency: "PLN",
        bedrooms: 1,
        bathrooms: 1,
        areaSqm: 28,
        furnished: true,
        publishedAt: new Date("2026-12-05T10:00:00.000Z"),
      },
    });
    await prisma.propertyMedia.create({
      data: {
        propertyId: krakow.id,
        listingId: krakowListing.id,
        kind: "PHOTO",
        storageKey: "dev-seed/krakow-studio-main.jpg",
        altText: "[DEV SEED] Kawalerka — placeholder metadanych (brak CDN)",
        sortOrder: 0,
      },
    });
    if (landlord.landlordProfile) {
      await prisma.propertyOwnership.create({
        data: {
          propertyId: krakow.id,
          landlordProfileId: landlord.landlordProfile.id,
          shareBasisPoints: 10000,
          isPrimary: true,
          startsOn: new Date("2026-01-01"),
        },
      });
    }
  }

  const notifKey = rentInvoiceId
    ? `rent_due:${rentInvoiceId}:2026-12-11:${IDS.tenant}`
    : `generic:dev-seed:${IDS.tenant}`;
  let notification = await prisma.notification.findUnique({
    where: { idempotencyKey: notifKey },
  });
  if (!notification) {
    notification = await prisma.notification.create({
      data: {
        userId: IDS.tenant,
        channel: "EMAIL",
        eventType: rentInvoiceId ? "RENT_DUE" : "GENERIC",
        locale: "pl",
        subject: "[DEV SEED] Termin czynszu — Mieszkanie testowe",
        body: "[DEV SEED] Przypomnienie deweloperskie. Nie jest to potwierdzenie płatności.",
        status: "PENDING",
        idempotencyKey: notifKey,
        relatedEntityType: rentInvoiceId ? "RentInvoice" : null,
        relatedEntityId: rentInvoiceId,
        payload: {
          propertyName: "[DEV SEED] Mieszkanie testowe",
          amountLabel: "4500.00 PLN",
          dueAt: "2026-12-07T00:00:00.000Z",
        },
      },
    });
  }

  console.log(
    "[DEV SEED] Development fixtures are loaded, including published listing",
    listing.slug,
    "tenant tenancy",
    tenancy?.id ?? "none",
    "rent invoice",
    rentInvoiceId ?? "none",
    "maintenance ticket",
    ticketId ?? "none",
    "and notification",
    notification.id,
    ". These records are not production data.",
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
