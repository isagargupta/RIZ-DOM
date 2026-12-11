/**
 * DEVELOPMENT SEED ONLY.
 *
 * This script writes clearly marked development fixtures.
 * It refuses to run unless RIZDOM_ALLOW_DEV_SEED=true and NODE_ENV is not production.
 * It does not represent production data and must not be used as a payment or CRM source of truth.
 */
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production" || process.env.RIZDOM_ALLOW_DEV_SEED !== "true") {
    throw new Error(
      "Development seed refused. Set RIZDOM_ALLOW_DEV_SEED=true outside production to load marked fixtures.",
    );
  }

  const landlord = await prisma.user.upsert({
    where: { email: "dev.landlord@rizdom.local" },
    update: {},
    create: {
      email: "dev.landlord@rizdom.local",
      displayName: "[DEV SEED] Landlord",
      locale: "pl",
      status: "ACTIVE",
      roles: { create: [{ role: Role.LANDLORD }] },
      landlordProfile: { create: { legalName: "[DEV SEED] Przykładowy właściciel" } },
    },
    include: { landlordProfile: true },
  });

  const manager = await prisma.user.upsert({
    where: { email: "dev.pm@rizdom.local" },
    update: {},
    create: {
      email: "dev.pm@rizdom.local",
      displayName: "[DEV SEED] Property Manager",
      locale: "pl",
      status: "ACTIVE",
      roles: { create: [{ role: Role.PROPERTY_MANAGER }] },
      staffProfile: { create: { employeeCode: "DEV-PM-001" } },
    },
  });

  const existing = await prisma.property.findFirst({
    where: { name: "[DEV SEED] Mieszkanie testowe" },
  });

  if (!existing && landlord.landlordProfile) {
    const property = await prisma.property.create({
      data: {
        name: "[DEV SEED] Mieszkanie testowe",
        addressLine1: "ul. Przykładowa 1",
        postalCode: "00-001",
        city: "Warszawa",
        country: "PL",
        timezone: "Europe/Warsaw",
        availability: "DRAFT",
        managementStatus: "ONBOARDING",
      },
    });

    await prisma.propertyOwnership.create({
      data: {
        propertyId: property.id,
        landlordProfileId: landlord.landlordProfile.id,
        shareBasisPoints: 10000,
        isPrimary: true,
        startsOn: new Date("2026-01-01"),
      },
    });

    await prisma.propertyManagementAssignment.create({
      data: {
        propertyId: property.id,
        managerUserId: manager.id,
        agreementRef: "DEV-SEED-ONLY",
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    });
  }

  console.log("[DEV SEED] Development fixtures are loaded. These records are not production data.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
