-- AlterTable
ALTER TABLE "order_item" ADD COLUMN     "unit_cost_cents" INTEGER;

-- AlterTable
ALTER TABLE "product" ADD COLUMN     "cost_cents" INTEGER;
