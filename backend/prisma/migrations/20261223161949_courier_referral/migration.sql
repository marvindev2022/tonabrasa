-- CreateTable
CREATE TABLE "courier_referral" (
    "courier_id" UUID NOT NULL,
    "referrer_id" UUID NOT NULL,
    "friend_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "courier_referral_pkey" PRIMARY KEY ("courier_id")
);

-- CreateIndex
CREATE INDEX "courier_referral_referrer_id_idx" ON "courier_referral"("referrer_id");
