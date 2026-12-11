-- Phase 4: portal announcements and RIZDOM communication threads.

CREATE TYPE "AnnouncementAudience" AS ENUM ('ALL_PORTALS', 'LANDLORDS', 'TENANTS', 'PROPERTY');
CREATE TYPE "PortalMessageAuthorKind" AS ENUM ('LANDLORD', 'TENANT', 'STAFF');

CREATE TABLE "Announcement" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" "AnnouncementAudience" NOT NULL DEFAULT 'ALL_PORTALS',
    "propertyId" UUID,
    "authorId" UUID,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Announcement_audience_publishedAt_idx" ON "Announcement"("audience", "publishedAt");
CREATE INDEX "Announcement_propertyId_idx" ON "Announcement"("propertyId");

ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "PortalMessage" (
    "id" UUID NOT NULL,
    "authorUserId" UUID NOT NULL,
    "authorKind" "PortalMessageAuthorKind" NOT NULL,
    "propertyId" UUID,
    "tenancyId" UUID,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "parentId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "PortalMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PortalMessage_authorUserId_createdAt_idx" ON "PortalMessage"("authorUserId", "createdAt");
CREATE INDEX "PortalMessage_propertyId_idx" ON "PortalMessage"("propertyId");
CREATE INDEX "PortalMessage_tenancyId_idx" ON "PortalMessage"("tenancyId");
CREATE INDEX "PortalMessage_parentId_idx" ON "PortalMessage"("parentId");

ALTER TABLE "PortalMessage" ADD CONSTRAINT "PortalMessage_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PortalMessage" ADD CONSTRAINT "PortalMessage_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PortalMessage" ADD CONSTRAINT "PortalMessage_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "Tenancy"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PortalMessage" ADD CONSTRAINT "PortalMessage_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "PortalMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
