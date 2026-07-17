-- CreateEnum
CREATE TYPE "OrganiserRole" AS ENUM ('ORGANISER', 'ADMIN');

-- CreateEnum
CREATE TYPE "EventStaffRole" AS ENUM ('CHECK_IN', 'OPS');

-- CreateEnum
CREATE TYPE "CheckInSource" AS ENUM ('BADGE_SCAN', 'SEARCH');

-- CreateEnum
CREATE TYPE "DuplicateReviewStatus" AS ENUM ('OPEN', 'MERGED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "LeadStage" AS ENUM ('NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CLOSED_WON', 'CLOSED_LOST');

-- CreateEnum
CREATE TYPE "EntitlementStatus" AS ENUM ('PENDING', 'ACTIVE', 'WAIVED', 'REFUNDED', 'DISPUTED');

-- AlterTable
ALTER TABLE "EmailLog" ADD COLUMN     "bodyHtml" TEXT;

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "nextFollowUpAt" TIMESTAMP(3),
ADD COLUMN     "stage" "LeadStage" NOT NULL DEFAULT 'NEW';

-- AlterTable
ALTER TABLE "Organiser" ADD COLUMN     "role" "OrganiserRole" NOT NULL DEFAULT 'ORGANISER';

-- AlterTable
ALTER TABLE "Visitor" ADD COLUMN     "normalizedEmail" TEXT,
ADD COLUMN     "normalizedPhone" TEXT;

UPDATE "Visitor"
SET
  "normalizedEmail" = LOWER(TRIM("email")),
  "normalizedPhone" = REGEXP_REPLACE("phone", '[^0-9]', '', 'g');

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "eventId" TEXT,
    "action" TEXT NOT NULL,
    "reason" TEXT,
    "targetType" TEXT,
    "targetId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportAccessGrant" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportAccessGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventStaff" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "EventStaffRole" NOT NULL,
    "accessTokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventStaff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CheckIn" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "staffId" TEXT,
    "source" "CheckInSource" NOT NULL,
    "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CheckIn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuplicateReview" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "primaryVisitorId" TEXT,
    "conflictingVisitorId" TEXT,
    "candidateName" TEXT,
    "candidatePhoneLast4" TEXT,
    "candidateEmailDomain" TEXT,
    "matchFields" JSONB NOT NULL,
    "status" "DuplicateReviewStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "DuplicateReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadNote" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventEntitlement" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "status" "EntitlementStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT NOT NULL DEFAULT 'stripe',
    "providerCustomerId" TEXT,
    "checkoutSessionId" TEXT,
    "paymentIntentId" TEXT,
    "priceId" TEXT,
    "amount" INTEGER,
    "currency" TEXT,
    "paidAt" TIMESTAMP(3),
    "reviewRequiredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventEntitlement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminAuditLog_adminId_createdAt_idx" ON "AdminAuditLog"("adminId", "createdAt");

-- CreateIndex
CREATE INDEX "AdminAuditLog_eventId_createdAt_idx" ON "AdminAuditLog"("eventId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportAccessGrant_adminId_eventId_expiresAt_idx" ON "SupportAccessGrant"("adminId", "eventId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventStaff_accessTokenHash_key" ON "EventStaff"("accessTokenHash");

-- CreateIndex
CREATE INDEX "EventStaff_eventId_idx" ON "EventStaff"("eventId");

-- CreateIndex
CREATE INDEX "CheckIn_staffId_checkedInAt_idx" ON "CheckIn"("staffId", "checkedInAt");

-- CreateIndex
CREATE UNIQUE INDEX "CheckIn_eventId_visitorId_key" ON "CheckIn"("eventId", "visitorId");

-- CreateIndex
CREATE INDEX "DuplicateReview_eventId_status_idx" ON "DuplicateReview"("eventId", "status");

-- CreateIndex
CREATE INDEX "LeadNote_leadId_createdAt_idx" ON "LeadNote"("leadId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventEntitlement_eventId_key" ON "EventEntitlement"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "EventEntitlement_checkoutSessionId_key" ON "EventEntitlement"("checkoutSessionId");

-- CreateIndex
CREATE INDEX "Visitor_eventId_normalizedPhone_idx" ON "Visitor"("eventId", "normalizedPhone");

-- CreateIndex
CREATE INDEX "Visitor_eventId_normalizedEmail_idx" ON "Visitor"("eventId", "normalizedEmail");

-- AddForeignKey
ALTER TABLE "AdminAuditLog" ADD CONSTRAINT "AdminAuditLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Organiser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAuditLog" ADD CONSTRAINT "AdminAuditLog_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportAccessGrant" ADD CONSTRAINT "SupportAccessGrant_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Organiser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportAccessGrant" ADD CONSTRAINT "SupportAccessGrant_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventStaff" ADD CONSTRAINT "EventStaff_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "EventStaff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateReview" ADD CONSTRAINT "DuplicateReview_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateReview" ADD CONSTRAINT "DuplicateReview_primaryVisitorId_fkey" FOREIGN KEY ("primaryVisitorId") REFERENCES "Visitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateReview" ADD CONSTRAINT "DuplicateReview_conflictingVisitorId_fkey" FOREIGN KEY ("conflictingVisitorId") REFERENCES "Visitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadNote" ADD CONSTRAINT "LeadNote_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventEntitlement" ADD CONSTRAINT "EventEntitlement_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
