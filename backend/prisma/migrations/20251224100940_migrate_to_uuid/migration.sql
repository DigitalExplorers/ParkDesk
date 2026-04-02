/*
  Warnings:

  - The primary key for the `guest_parking_record` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `parking_spot` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `system_settings` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `tenant` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `user` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- DropForeignKey
ALTER TABLE "guest_parking_record" DROP CONSTRAINT "guest_parking_record_spot_id_fkey";

-- DropForeignKey
ALTER TABLE "guest_parking_record" DROP CONSTRAINT "guest_parking_record_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "parking_spot" DROP CONSTRAINT "parking_spot_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "system_settings" DROP CONSTRAINT "system_settings_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "user" DROP CONSTRAINT "user_tenant_id_fkey";

-- AlterTable
ALTER TABLE "guest_parking_record" DROP CONSTRAINT "guest_parking_record_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "spot_id" SET DATA TYPE TEXT,
ALTER COLUMN "tenant_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "guest_parking_record_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "guest_parking_record_id_seq";

-- AlterTable
ALTER TABLE "parking_spot" DROP CONSTRAINT "parking_spot_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "tenant_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "parking_spot_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "parking_spot_id_seq";

-- AlterTable
ALTER TABLE "system_settings" DROP CONSTRAINT "system_settings_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "tenant_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "system_settings_id_seq";

-- AlterTable
ALTER TABLE "tenant" DROP CONSTRAINT "tenant_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "tenant_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "tenant_id_seq";

-- AlterTable
ALTER TABLE "user" DROP CONSTRAINT "user_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "tenant_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "user_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "user_id_seq";

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parking_spot" ADD CONSTRAINT "parking_spot_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_parking_record" ADD CONSTRAINT "guest_parking_record_spot_id_fkey" FOREIGN KEY ("spot_id") REFERENCES "parking_spot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_parking_record" ADD CONSTRAINT "guest_parking_record_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
