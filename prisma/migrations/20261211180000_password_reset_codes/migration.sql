-- Additive only: one "forgot password" code per employee.
CREATE TABLE IF NOT EXISTS "PasswordResetCode" (
    "employeeId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetCode_pkey" PRIMARY KEY ("employeeId"),
    CONSTRAINT "PasswordResetCode_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Supabase exposes the public schema over its API; the app connects as owner and is unaffected.
ALTER TABLE "PasswordResetCode" ENABLE ROW LEVEL SECURITY;
