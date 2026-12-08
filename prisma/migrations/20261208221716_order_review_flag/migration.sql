-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "needsReview" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reviewReason" TEXT;

-- CreateIndex
CREATE INDEX "Order_needsReview_idx" ON "Order"("needsReview");
