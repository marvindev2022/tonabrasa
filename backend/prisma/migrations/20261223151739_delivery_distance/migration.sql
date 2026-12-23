-- AlterTable
ALTER TABLE "address" ADD COLUMN     "distance_meters" INTEGER,
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "order" ADD COLUMN     "distance_meters" INTEGER,
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "delivery_base_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "delivery_per_km_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "location" TEXT NOT NULL DEFAULT '';
