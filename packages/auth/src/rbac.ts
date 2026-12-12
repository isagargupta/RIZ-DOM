import {
  PERMISSIONS,
  STAFF_ROLES,
  type AppSurface,
  type Permission,
  type PropertyAccessRecord,
  type Role,
  type SessionActor,
} from "@rizdom/types";

const ALL_PERMISSIONS: readonly Permission[] = PERMISSIONS;

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  ADMIN: ALL_PERMISSIONS.filter((permission) => permission !== "platform.manage"),
  OPERATIONS_MANAGER: [
    "properties.read",
    "properties.write",
    "properties.assign_management",
    "ownership.read",
    "ownership.write",
    "tenancies.read",
    "tenancies.write",
    "landlords.read",
    "tenants.read",
    "maintenance.read",
    "maintenance.write",
    "maintenance.assign",
    "documents.read",
    "documents.write",
    "crm.read",
    "crm.write",
    "reports.read",
    "portal.admin",
  ],
  PROPERTY_MANAGER: [
    "properties.read",
    "properties.write",
    "properties.assign_management",
    "ownership.read",
    "ownership.write",
    "tenancies.read",
    "tenancies.write",
    "landlords.read",
    "tenants.read",
    "maintenance.read",
    "maintenance.write",
    "maintenance.assign",
    "documents.read",
    "documents.write",
    "crm.read",
    "crm.write",
    "portal.admin",
  ],
  FINANCE_MANAGER: [
    "properties.read",
    "ownership.read",
    "tenancies.read",
    "landlords.read",
    "finance.read",
    "finance.write",
    "finance.payout",
    "reports.read",
    "audit.read",
    "documents.read",
    "portal.admin",
  ],
  CUSTOMER_SUPPORT: [
    "properties.read",
    "tenancies.read",
    "landlords.read",
    "tenants.read",
    "maintenance.read",
    "support.read",
    "support.write",
    "documents.read",
    "crm.read",
    "crm.write",
    "portal.admin",
  ],
  SALES_AGENT: [
    "properties.read",
    "crm.read",
    "crm.write",
    "landlords.read",
    "documents.read",
    "portal.admin",
  ],
  LANDLORD: [
    "portal.landlord",
    "properties.read",
    "ownership.read",
    "tenancies.read",
    "finance.read",
    "documents.read",
    "maintenance.read",
  ],
  TENANT: [
    "portal.tenant",
    "tenancies.read",
    "maintenance.read",
    "maintenance.write",
    "documents.read",
    "finance.read",
  ],
  CONTRACTOR: ["portal.contractor", "jobs.read_assigned", "jobs.update_assigned", "documents.read"],
};

export const SURFACE_ROLES: Record<AppSurface, readonly Role[]> = {
  web: [],
  landlord: ["LANDLORD", "SUPER_ADMIN", "ADMIN"],
  tenant: ["TENANT", "SUPER_ADMIN", "ADMIN"],
  admin: STAFF_ROLES,
  contractor: ["CONTRACTOR", "SUPER_ADMIN", "ADMIN"],
};

export function permissionsFor(roles: readonly Role[]): Set<Permission> {
  const granted = new Set<Permission>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role]) {
      granted.add(permission);
    }
  }
  return granted;
}

export function hasPermission(roles: readonly Role[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}

export function hasAnyRole(roles: readonly Role[], allowed: readonly Role[]): boolean {
  return roles.some((role) => allowed.includes(role));
}

export function canAccessSurface(actor: SessionActor, surface: AppSurface): boolean {
  if (surface === "web") return true;
  return hasAnyRole(actor.roles, SURFACE_ROLES[surface]);
}

export function canAccessProperty(actor: SessionActor, record: PropertyAccessRecord): boolean {
  if (actor.roles.includes("SUPER_ADMIN") || actor.roles.includes("ADMIN")) {
    return true;
  }

  if (actor.roles.includes("LANDLORD") && record.ownerUserIds.includes(actor.userId)) {
    return true;
  }

  if (actor.roles.includes("TENANT") && record.tenantUserIds.includes(actor.userId)) {
    return true;
  }

  if (actor.roles.includes("CONTRACTOR") && record.contractorUserIds.includes(actor.userId)) {
    return true;
  }

  if (
    actor.roles.some((role) => STAFF_ROLES.includes(role)) &&
    record.managerUserIds.includes(actor.userId)
  ) {
    return true;
  }

  if (
    actor.roles.includes("OPERATIONS_MANAGER") ||
    actor.roles.includes("FINANCE_MANAGER") ||
    actor.roles.includes("CUSTOMER_SUPPORT")
  ) {
    return hasPermission(actor.roles, "properties.read");
  }

  return false;
}

export function canAccessAssignedJob(
  actor: SessionActor,
  assignedContractorUserId: string,
): boolean {
  if (actor.roles.includes("SUPER_ADMIN") || actor.roles.includes("ADMIN")) {
    return true;
  }
  if (actor.roles.some((role) => STAFF_ROLES.includes(role))) {
    return hasPermission(actor.roles, "maintenance.read");
  }
  return actor.roles.includes("CONTRACTOR") && actor.userId === assignedContractorUserId;
}
