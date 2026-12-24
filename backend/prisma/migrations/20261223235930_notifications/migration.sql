ALTER TABLE "push_subscription" ADD COLUMN "audience" TEXT;

CREATE TABLE "notification" (
    "id" UUID NOT NULL,
    "audience" TEXT NOT NULL,
    "order_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "notification_audience_created_at_idx" ON "notification"("audience", "created_at");
