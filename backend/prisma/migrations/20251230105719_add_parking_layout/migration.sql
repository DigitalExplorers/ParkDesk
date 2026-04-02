-- CreateEnum
CREATE TYPE "layout_type" AS ENUM ('GRID', 'L_SHAPE', 'U_SHAPE', 'CUSTOM');

-- AlterTable
ALTER TABLE "parking_spot" ADD COLUMN     "layout_id" TEXT;

-- CreateTable
CREATE TABLE "parking_layout" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "layout_type" "layout_type" NOT NULL,
    "total_spots" INTEGER NOT NULL,
    "config" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "tenant_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parking_layout_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "parking_spot" ADD CONSTRAINT "parking_spot_layout_id_fkey" FOREIGN KEY ("layout_id") REFERENCES "parking_layout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parking_layout" ADD CONSTRAINT "parking_layout_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
