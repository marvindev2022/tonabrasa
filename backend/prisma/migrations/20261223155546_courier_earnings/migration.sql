-- AlterTable
ALTER TABLE "address" ADD COLUMN     "duration_seconds" INTEGER;

-- AlterTable
ALTER TABLE "delivery_run" ADD COLUMN     "duration_seconds" INTEGER,
ADD COLUMN     "fee_share_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "fuel_cents" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "order" ADD COLUMN     "duration_seconds" INTEGER,
ADD COLUMN     "pickup_code" TEXT;

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "courier_percent" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "fuel_price_cents" INTEGER NOT NULL DEFAULT 620,
ADD COLUMN     "km_per_liter" INTEGER NOT NULL DEFAULT 40;

UPDATE "order" SET "pickup_code" = lpad(floor(random() * 10000)::int::text, 4, '0') WHERE "fulfillment" = 'delivery' AND "status" NOT IN ('completed', 'cancelled');
