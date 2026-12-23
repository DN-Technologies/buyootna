-- Admin 2-step sign-in (Super Admin plan P0-3). A new table only: nothing
-- existing changes, and no admin has 2-step until they set it up.
CREATE TABLE "AdminTwoStep" (
    "userId" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "enabledAt" TIMESTAMP(3),
    "backupCodeHashes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastUsedStep" INTEGER,
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminTwoStep_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "AdminTwoStep" ADD CONSTRAINT "AdminTwoStep_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
