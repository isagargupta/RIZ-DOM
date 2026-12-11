-- Phase 8: hot-path indexes for reporting, rent scans, and multi-city filters.

CREATE INDEX IF NOT EXISTS "RentInvoice_status_dueAt_idx" ON "RentInvoice"("status", "dueAt");

CREATE INDEX IF NOT EXISTS "MaintenanceTicket_status_updatedAt_idx"
  ON "MaintenanceTicket"("status", "updatedAt");

CREATE INDEX IF NOT EXISTS "MaintenanceTicket_createdAt_idx"
  ON "MaintenanceTicket"("createdAt");

CREATE INDEX IF NOT EXISTS "Property_country_city_managementStatus_idx"
  ON "Property"("country", "city", "managementStatus");

CREATE INDEX IF NOT EXISTS "Tenancy_status_endsOn_idx" ON "Tenancy"("status", "endsOn");
