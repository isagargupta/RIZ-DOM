-- Row-level security for property isolation.
-- Policies use current_setting('app.current_user_id', true), set per request via withRlsContext.
-- Table owners (migration/seed) bypass RLS unless a dedicated non-owner app role is used.
-- Production should connect as a non-owner role so these policies apply. Application code still
-- enforces RBAC and calls withRlsContext for session-scoped filtering.

ALTER TABLE "Property" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PropertyOwnership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PropertyManagementAssignment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Document" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LandlordProfile" ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION app_current_user_id() RETURNS uuid AS $$
DECLARE
  raw text := nullif(current_setting('app.current_user_id', true), '');
BEGIN
  IF raw IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN raw::uuid;
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION app_user_has_staff_role(uid uuid) RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "RoleAssignment" ra
    WHERE ra."userId" = uid
      AND ra."revokedAt" IS NULL
      AND ra.role IN (
        'SUPER_ADMIN',
        'ADMIN',
        'OPERATIONS_MANAGER',
        'PROPERTY_MANAGER',
        'FINANCE_MANAGER',
        'CUSTOMER_SUPPORT',
        'SALES_AGENT'
      )
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_user_is_admin(uid uuid) RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "RoleAssignment" ra
    WHERE ra."userId" = uid
      AND ra."revokedAt" IS NULL
      AND ra.role IN ('SUPER_ADMIN', 'ADMIN')
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_user_owns_property(uid uuid, property_id uuid) RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "PropertyOwnership" po
    JOIN "LandlordProfile" lp ON lp.id = po."landlordProfileId"
    WHERE po."propertyId" = property_id
      AND po."deletedAt" IS NULL
      AND lp."deletedAt" IS NULL
      AND lp."userId" = uid
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_user_manages_property(uid uuid, property_id uuid) RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "PropertyManagementAssignment" pma
    WHERE pma."propertyId" = property_id
      AND pma."managerUserId" = uid
      AND pma."endsAt" IS NULL
  );
$$ LANGUAGE sql STABLE;

-- Property: staff with admin privileges, assigned managers, owners, or elevated ops/finance/support.
CREATE POLICY property_select ON "Property"
  FOR SELECT
  USING (
    app_current_user_id() IS NOT NULL
    AND (
      app_user_is_admin(app_current_user_id())
      OR app_user_owns_property(app_current_user_id(), id)
      OR app_user_manages_property(app_current_user_id(), id)
      OR app_user_has_staff_role(app_current_user_id())
    )
  );

CREATE POLICY property_insert ON "Property"
  FOR INSERT
  WITH CHECK (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  );

CREATE POLICY property_update ON "Property"
  FOR UPDATE
  USING (
    app_current_user_id() IS NOT NULL
    AND (
      app_user_is_admin(app_current_user_id())
      OR app_user_manages_property(app_current_user_id(), id)
      OR app_user_has_staff_role(app_current_user_id())
    )
  );

-- Ownership: owners see their rows; staff can manage.
CREATE POLICY ownership_select ON "PropertyOwnership"
  FOR SELECT
  USING (
    app_current_user_id() IS NOT NULL
    AND (
      app_user_is_admin(app_current_user_id())
      OR app_user_has_staff_role(app_current_user_id())
      OR EXISTS (
        SELECT 1 FROM "LandlordProfile" lp
        WHERE lp.id = "PropertyOwnership"."landlordProfileId"
          AND lp."userId" = app_current_user_id()
      )
    )
  );

CREATE POLICY ownership_insert ON "PropertyOwnership"
  FOR INSERT
  WITH CHECK (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  );

CREATE POLICY ownership_update ON "PropertyOwnership"
  FOR UPDATE
  USING (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  );

-- Management assignments
CREATE POLICY management_select ON "PropertyManagementAssignment"
  FOR SELECT
  USING (
    app_current_user_id() IS NOT NULL
    AND (
      app_user_is_admin(app_current_user_id())
      OR app_user_has_staff_role(app_current_user_id())
      OR "managerUserId" = app_current_user_id()
      OR app_user_owns_property(app_current_user_id(), "propertyId")
    )
  );

CREATE POLICY management_write ON "PropertyManagementAssignment"
  FOR ALL
  USING (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  )
  WITH CHECK (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  );

-- Documents tied to accessible properties
CREATE POLICY document_select ON "Document"
  FOR SELECT
  USING (
    app_current_user_id() IS NOT NULL
    AND (
      app_user_is_admin(app_current_user_id())
      OR app_user_has_staff_role(app_current_user_id())
      OR ("propertyId" IS NOT NULL AND app_user_owns_property(app_current_user_id(), "propertyId"))
      OR ("propertyId" IS NOT NULL AND app_user_manages_property(app_current_user_id(), "propertyId"))
    )
  );

CREATE POLICY document_write ON "Document"
  FOR ALL
  USING (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  )
  WITH CHECK (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  );

-- Landlord profiles: self or staff
CREATE POLICY landlord_profile_select ON "LandlordProfile"
  FOR SELECT
  USING (
    app_current_user_id() IS NOT NULL
    AND (
      "userId" = app_current_user_id()
      OR app_user_has_staff_role(app_current_user_id())
    )
  );

CREATE POLICY landlord_profile_write ON "LandlordProfile"
  FOR ALL
  USING (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  )
  WITH CHECK (
    app_current_user_id() IS NOT NULL
    AND app_user_has_staff_role(app_current_user_id())
  );
