/*
  Warnings:

  - Made the column `spot_id` on table `guest_parking_record` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "guest_parking_record" DROP CONSTRAINT "guest_parking_record_spot_id_fkey";

-- AlterTable
ALTER TABLE "guest_parking_record" ALTER COLUMN "spot_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "guest_parking_record" ADD CONSTRAINT "guest_parking_record_spot_id_fkey" FOREIGN KEY ("spot_id") REFERENCES "parking_spot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
