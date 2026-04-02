/*
  Warnings:

  - A unique constraint covering the columns `[spot_number,tenant_id]` on the table `parking_spot` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "parking_spot_spot_number_key";

-- CreateIndex
CREATE UNIQUE INDEX "parking_spot_spot_number_tenant_id_key" ON "parking_spot"("spot_number", "tenant_id");
