-- CreateEnum
CREATE TYPE "OnboardingStep" AS ENUM ('PROFILE', 'LINK_BANK', 'DONE');

-- CreateEnum
CREATE TYPE "CategorySource" AS ENUM ('MONO', 'RULES', 'USER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "consentAt" TIMESTAMP(3),
ADD COLUMN     "dateOfBirth" DATE,
ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "onboardingStep" "OnboardingStep" NOT NULL DEFAULT 'PROFILE',
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "stateOfResidence" TEXT,
ALTER COLUMN "name" SET DEFAULT '';

-- AlterTable
ALTER TABLE "BankLink" ADD COLUMN     "accountType" TEXT,
ADD COLUMN     "source" "TxSource" NOT NULL DEFAULT 'MONO';

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "categorySource" "CategorySource" NOT NULL DEFAULT 'RULES';

-- CreateTable
CREATE TABLE "CategoryRule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CategoryRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CategoryRule_userId_pattern_key" ON "CategoryRule"("userId", "pattern");

-- AddForeignKey
ALTER TABLE "CategoryRule" ADD CONSTRAINT "CategoryRule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

