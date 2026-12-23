-- AlterTable
ALTER TABLE "order" ADD COLUMN     "run_id" UUID,
ADD COLUMN     "run_position" INTEGER;

-- CreateTable
CREATE TABLE "delivery_run" (
    "id" UUID NOT NULL,
    "courier_id" UUID NOT NULL,
    "distance_meters" INTEGER,
    "path" JSONB,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ,

    CONSTRAINT "delivery_run_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "delivery_run_courier_id_finished_at_idx" ON "delivery_run"("courier_id", "finished_at");

-- AddForeignKey
ALTER TABLE "order" ADD CONSTRAINT "order_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "delivery_run"("id") ON DELETE SET NULL ON UPDATE CASCADE;
