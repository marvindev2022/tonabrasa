-- AlterTable
ALTER TABLE "order" ADD COLUMN     "reserved" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "product" ADD COLUMN     "daily_limit" INTEGER,
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "promo_price_cents" INTEGER,
ADD COLUMN     "stock_day" TEXT;

-- CreateTable
CREATE TABLE "combo_item" (
    "combo_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "combo_item_pkey" PRIMARY KEY ("combo_id","product_id")
);

-- AddForeignKey
ALTER TABLE "combo_item" ADD CONSTRAINT "combo_item_combo_id_fkey" FOREIGN KEY ("combo_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "combo_item" ADD CONSTRAINT "combo_item_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE "order" o SET reserved = (
  SELECT COALESCE(jsonb_object_agg(i.product_id, i.total), '{}')
  FROM (SELECT product_id, SUM(quantity) AS total FROM order_item WHERE order_id = o.id GROUP BY product_id) i
);
