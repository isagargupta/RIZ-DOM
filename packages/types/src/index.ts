export const ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "OPERATIONS_MANAGER",
  "PROPERTY_MANAGER",
  "FINANCE_MANAGER",
  "CUSTOMER_SUPPORT",
  "SALES_AGENT",
  "LANDLORD",
  "TENANT",
  "CONTRACTOR",
] as const;

export type Role = (typeof ROLES)[number];

export const STAFF_ROLES: readonly Role[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "OPERATIONS_MANAGER",
  "PROPERTY_MANAGER",
  "FINANCE_MANAGER",
  "CUSTOMER_SUPPORT",
  "SALES_AGENT",
];

export const PERMISSIONS = [
  "platform.manage",
  "users.manage",
  "roles.assign",
  "properties.read",
  "properties.write",
  "properties.assign_management",
  "ownership.read",
  "ownership.write",
  "tenancies.read",
  "tenancies.write",
  "landlords.read",
  "tenants.read",
  "finance.read",
  "finance.write",
  "finance.payout",
  "maintenance.read",
  "maintenance.write",
  "maintenance.assign",
  "jobs.read_assigned",
  "jobs.update_assigned",
  "crm.read",
  "crm.write",
  "documents.read",
  "documents.write",
  "support.read",
  "support.write",
  "reports.read",
  "audit.read",
  "portal.landlord",
  "portal.tenant",
  "portal.admin",
  "portal.contractor",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const CURRENCIES = ["PLN", "EUR", "USD", "GBP"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

/** Money is always integer minor units plus an explicit ISO currency. */
export type Money = {
  amountMinor: number;
  currency: CurrencyCode;
};

export type AppSurface = "web" | "landlord" | "tenant" | "admin" | "contractor";

export type SessionActor = {
  userId: string;
  email: string;
  displayName: string;
  roles: Role[];
  locale: "pl" | "en";
};

export type PropertyAccessRecord = {
  propertyId: string;
  ownerUserIds: string[];
  managerUserIds: string[];
  tenantUserIds: string[];
  contractorUserIds: string[];
};

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isStaffRole(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}
