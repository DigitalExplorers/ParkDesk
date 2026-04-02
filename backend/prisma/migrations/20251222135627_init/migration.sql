/*
  Warnings:

  - The `status` column on the `parking_spot` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "parking_spot_status" AS ENUM ('AVAILABLE', 'OCCUPIED', 'RESERVED', 'OUT_OF_SERVICE');

-- AlterTable
ALTER TABLE "parking_spot" DROP COLUMN "status",
ADD COLUMN     "status" "parking_spot_status" NOT NULL DEFAULT 'AVAILABLE';
