-- CreateEnum
CREATE TYPE "InsightPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "InsightSource" AS ENUM ('MODEL', 'RULES');

-- CreateTable
CREATE TABLE "ContactInsight" (
    "id" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "nextStep" TEXT NOT NULL,
    "priority" "InsightPriority" NOT NULL,
    "source" "InsightSource" NOT NULL,
    "model" TEXT,
    "inputHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactInsight_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContactInsight_contactId_key" ON "ContactInsight"("contactId");

-- AddForeignKey
ALTER TABLE "ContactInsight" ADD CONSTRAINT "ContactInsight_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
