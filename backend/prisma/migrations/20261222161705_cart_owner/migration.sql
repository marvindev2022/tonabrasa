ALTER TABLE "cart" ADD COLUMN "user_id" UUID;

CREATE UNIQUE INDEX "cart_user_id_key" ON "cart"("user_id");
