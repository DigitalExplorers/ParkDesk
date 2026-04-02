/*
  Warnings:

  - The values [L_SHAPE] on the enum `layout_type` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "layout_type_new" AS ENUM ('GRID', 'U_SHAPE', 'CUSTOM');
ALTER TABLE "parking_layout" ALTER COLUMN "layout_type" TYPE "layout_type_new" USING ("layout_type"::text::"layout_type_new");
ALTER TYPE "layout_type" RENAME TO "layout_type_old";
ALTER TYPE "layout_type_new" RENAME TO "layout_type";
DROP TYPE "public"."layout_type_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "guest_parking_record" DROP CONSTRAINT "guest_parking_record_spot_id_fkey";

-- AlterTable
ALTER TABLE "guest_parking_record" ADD COLUMN     "qr_code" TEXT,
ALTER COLUMN "spot_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "guest_parking_record" ADD CONSTRAINT "guest_parking_record_spot_id_fkey" FOREIGN KEY ("spot_id") REFERENCES "parking_spot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
