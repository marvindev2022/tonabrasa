-- AlterTable
ALTER TABLE "product" ADD COLUMN     "portion_size" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "purchase_cents" INTEGER,
ADD COLUMN     "purchase_unit" TEXT NOT NULL DEFAULT 'un';
