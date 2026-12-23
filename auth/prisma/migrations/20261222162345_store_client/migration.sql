-- CreateTable
CREATE TABLE "store_client" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "redirect_uris" TEXT[],
    "origins" TEXT[],

    CONSTRAINT "store_client_pkey" PRIMARY KEY ("id")
);
