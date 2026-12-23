-- CreateTable
CREATE TABLE "cash_session" (
    "id" UUID NOT NULL,
    "opened_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "opened_by" UUID NOT NULL,
    "opening_cents" INTEGER NOT NULL,
    "closed_at" TIMESTAMPTZ,
    "closed_by" UUID,
    "expected_cents" INTEGER,
    "counted_cents" INTEGER,

    CONSTRAINT "cash_session_pkey" PRIMARY KEY ("id")
);
