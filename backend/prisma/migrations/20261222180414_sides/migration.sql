-- AlterTable
ALTER TABLE "category" ADD COLUMN     "is_sides" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "product" ADD COLUMN     "sides_included" INTEGER NOT NULL DEFAULT 0;
