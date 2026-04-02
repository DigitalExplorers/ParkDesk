-- CreateEnum
CREATE TYPE "billing_mode" AS ENUM ('DAILY', 'HOURLY');

-- AlterTable
ALTER TABLE "guest_parking_record" ADD COLUMN     "actual_checkout_datetime" TIMESTAMP(3),
ADD COLUMN     "billing_mode" "billing_mode" NOT NULL DEFAULT 'DAILY',
ADD COLUMN     "hourly_rate" DECIMAL(65,30);

-- AlterTable
ALTER TABLE "system_settings" ADD COLUMN     "price_per_hour" DECIMAL(65,30) NOT NULL DEFAULT 5.00;
