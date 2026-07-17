ALTER TABLE "Booth" ALTER COLUMN "magicAccessToken" DROP NOT NULL;
ALTER TABLE "Booth" ADD COLUMN "magicAccessTokenHash" TEXT;

CREATE UNIQUE INDEX "Booth_magicAccessTokenHash_key" ON "Booth"("magicAccessTokenHash");
