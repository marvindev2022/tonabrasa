-- AlterTable
ALTER TABLE "order" ADD COLUMN     "code_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "code_confirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "delivery_code" TEXT;
