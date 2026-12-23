-- AlterTable
ALTER TABLE "order" ADD COLUMN     "coupon_code" TEXT;

-- CreateTable
CREATE TABLE "coupon" (
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "percent" INTEGER NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "featured" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "coupon_pkey" PRIMARY KEY ("code")
);
