-- CreateEnum
CREATE TYPE "role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'FRONT_DESK');

-- CreateEnum
CREATE TYPE "tenant_type" AS ENUM ('HOTEL', 'PARKING_LOT', 'SHOPPING_MALL');

-- CreateTable
CREATE TABLE "tenant" (
    "id" SERIAL NOT NULL,
    "registration_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "type" "tenant_type" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "role" NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parking_spot" (
    "id" SERIAL NOT NULL,
    "spot_number" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "tenant_id" INTEGER NOT NULL,

    CONSTRAINT "parking_spot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guest_parking_record" (
    "id" SERIAL NOT NULL,
    "guest_first_name" TEXT NOT NULL,
    "guest_last_name" TEXT NOT NULL,
    "guest_mobile_number" TEXT NOT NULL,
    "reservation_number" TEXT,
    "room_number" TEXT,
    "vehicle_make" TEXT,
    "vehicle_model" TEXT,
    "vehicle_color" TEXT,
    "license_plate" TEXT,
    "start_datetime" TIMESTAMP(3) NOT NULL,
    "end_datetime" TIMESTAMP(3) NOT NULL,
    "rate" DECIMAL(65,30) NOT NULL DEFAULT 20.00,
    "total_amount" DECIMAL(65,30),
    "checked_out" BOOLEAN NOT NULL DEFAULT false,
    "spot_id" INTEGER,
    "tenant_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guest_parking_record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" SERIAL NOT NULL,
    "price_per_day" DECIMAL(65,30) NOT NULL DEFAULT 20.00,
    "total_spots" INTEGER NOT NULL DEFAULT 35,
    "tenant_id" INTEGER NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenant_registration_code_key" ON "tenant"("registration_code");

-- CreateIndex
CREATE UNIQUE INDEX "user_username_key" ON "user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "parking_spot_spot_number_key" ON "parking_spot"("spot_number");

-- CreateIndex
CREATE UNIQUE INDEX "guest_parking_record_tenant_id_license_plate_key" ON "guest_parking_record"("tenant_id", "license_plate");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_tenant_id_key" ON "system_settings"("tenant_id");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parking_spot" ADD CONSTRAINT "parking_spot_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_parking_record" ADD CONSTRAINT "guest_parking_record_spot_id_fkey" FOREIGN KEY ("spot_id") REFERENCES "parking_spot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_parking_record" ADD CONSTRAINT "guest_parking_record_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
