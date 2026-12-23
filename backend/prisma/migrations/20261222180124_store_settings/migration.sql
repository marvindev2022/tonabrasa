-- CreateTable
CREATE TABLE "store_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "hours" JSONB,
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "phone" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "legal_name" TEXT NOT NULL DEFAULT '',
    "document" TEXT NOT NULL DEFAULT '',
    "pix_key" TEXT NOT NULL DEFAULT '',
    "pix_name" TEXT NOT NULL DEFAULT '',
    "pix_city" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id")
);
