-- Brings the migration history up to date with schema.prisma. These objects were
-- added to the live database without a migration, so a database built from the
-- migrations alone was missing them.
-- Additive and safe to run where they already exist: nothing is dropped or rewritten.

ALTER TABLE "AuditLog"
  ADD COLUMN IF NOT EXISTS "actorId" TEXT,
  ADD COLUMN IF NOT EXISTS "actorNameSnapshot" TEXT,
  ADD COLUMN IF NOT EXISTS "actorType" TEXT DEFAULT 'SYSTEM',
  ADD COLUMN IF NOT EXISTS "category" TEXT DEFAULT 'SECURITY',
  ADD COLUMN IF NOT EXISTS "changes" TEXT,
  ADD COLUMN IF NOT EXISTS "correlationId" TEXT,
  ADD COLUMN IF NOT EXISTS "eventKey" TEXT,
  ADD COLUMN IF NOT EXISTS "outcome" TEXT DEFAULT 'SUCCESS',
  ADD COLUMN IF NOT EXISTS "reason" TEXT,
  ADD COLUMN IF NOT EXISTS "requestId" TEXT,
  ADD COLUMN IF NOT EXISTS "severity" TEXT DEFAULT 'NORMAL';

ALTER TABLE "Category"
  ADD COLUMN IF NOT EXISTS "defaultTemplateId" TEXT,
  ADD COLUMN IF NOT EXISTS "isVisible" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "parentId" TEXT,
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "DeliveryJob"
  ADD COLUMN IF NOT EXISTS "collectedAmount" INTEGER,
  ADD COLUMN IF NOT EXISTS "courierReceiptRef" TEXT;

ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "telegramError" TEXT,
  ADD COLUMN IF NOT EXISTS "telegramSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "telegramStatus" TEXT DEFAULT 'PENDING';

CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_category_idx" ON "AuditLog"("category");
CREATE INDEX IF NOT EXISTS "AuditLog_severity_idx" ON "AuditLog"("severity");
CREATE INDEX IF NOT EXISTS "AuditLog_outcome_idx" ON "AuditLog"("outcome");
CREATE INDEX IF NOT EXISTS "AuditLog_correlationId_idx" ON "AuditLog"("correlationId");
CREATE INDEX IF NOT EXISTS "AuditLog_entityId_idx" ON "AuditLog"("entityId");
CREATE INDEX IF NOT EXISTS "AuditLog_actorId_idx" ON "AuditLog"("actorId");
CREATE INDEX IF NOT EXISTS "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX IF NOT EXISTS "Category_parentId_sortOrder_idx" ON "Category"("parentId", "sortOrder");
CREATE INDEX IF NOT EXISTS "Category_defaultTemplateId_idx" ON "Category"("defaultTemplateId");
CREATE INDEX IF NOT EXISTS "Order_telegramStatus_idx" ON "Order"("telegramStatus");

-- NOT VALID: new rows are checked, but old data can never make the deploy fail.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Category_parentId_fkey') THEN
    ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Category_defaultTemplateId_fkey') THEN
    ALTER TABLE "Category" ADD CONSTRAINT "Category_defaultTemplateId_fkey"
      FOREIGN KEY ("defaultTemplateId") REFERENCES "ProductTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE NOT VALID;
  END IF;
END $$;
