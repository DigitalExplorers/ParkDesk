import bcryptjs from "bcryptjs";
import { prismaClient } from "./prisma-client";
import {
    DEFAULT_PARKING_SPOTS,
    DEFAULT_PRICING_PER_DAY,
    DEFAULT_REGISTRATION_CODE,
    DEFAULT_TENANT_NAME,
    DEFAULT_TENANT_TYPE,
    SYSTEM_TENANT_CODE,
    SYSTEM_TENANT_NAME,
} from "../constants";
import { RolesEnum, ParkingSpotStatusEnum, LayoutTypeEnum } from "../types/graphql";
import { generateDefaultLayouts } from "../utils/layout-utils";

export async function initializeDatabase() {
    try {
        console.log("🔍 Checking database initialization...");

        const existingSystemTenant = await prismaClient.tenant.findUnique({
            where: { registration_code: SYSTEM_TENANT_CODE },
        });

        const systemTenant = existingSystemTenant || await (async () => {
            console.log("📝 Creating system tenant for superadmin...");
            const newTenant = await prismaClient.tenant.create({
                data: {
                    registration_code: SYSTEM_TENANT_CODE,
                    name: SYSTEM_TENANT_NAME,
                    type: "PARKING_LOT",
                },
            });
            console.log("✅ System tenant created");
            return newTenant;
        })();

        if (existingSystemTenant) {
            console.log("✓ System tenant already exists");
        }

        // Create super admin user on system tenant
        const existingSuperAdmin = await prismaClient.user.findFirst({
            where: {
                username: process.env.SUPER_ADMIN_USERNAME,
                tenant_id: systemTenant.id,
                role: RolesEnum.SUPER_ADMIN,
            },
        });

        if (!existingSuperAdmin) {
            console.log("📝 Creating super admin user on system tenant...");
            const hash = await bcryptjs.hash(process.env.SUPER_ADMIN_PASSWORD as string, 10);

            await prismaClient.user.create({
                data: {
                    name: "Super Admin",
                    username: process.env.SUPER_ADMIN_USERNAME as string,
                    password_hash: hash,
                    role: RolesEnum.SUPER_ADMIN,
                    tenant_id: systemTenant.id,
                },
            });

            console.log("✅ Created SUPER_ADMIN user on system tenant:");
            console.log(`  username: ${process.env.SUPER_ADMIN_USERNAME}`);
        } else {
            console.log("✓ SUPER_ADMIN user already exists on system tenant");
        }

        // Create operational tenant from env-configured defaults.
        const existingOperationalTenant = await prismaClient.tenant.findUnique({
            where: { registration_code: DEFAULT_REGISTRATION_CODE },
        });

        const operationalTenant = existingOperationalTenant || await (async () => {
            console.log(`📝 Creating operational tenant (${DEFAULT_TENANT_NAME})...`);
            const newTenant = await prismaClient.tenant.create({
                data: {
                    registration_code: DEFAULT_REGISTRATION_CODE,
                    name: DEFAULT_TENANT_NAME,
                    type: DEFAULT_TENANT_TYPE as "HOTEL" | "PARKING_LOT" | "SHOPPING_MALL",
                },
            });
            console.log("✅ Operational tenant created");
            return newTenant;
        })();

        if (existingOperationalTenant) {
            console.log("✓ Operational tenant already exists");
        }

        // Ensure admin user exists and is attached to the operational tenant.
        const adminHash = await bcryptjs.hash(process.env.ADMIN_PASSWORD as string, 10);
        const adminUsername = process.env.ADMIN_USERNAME as string;

        await prismaClient.user.upsert({
            where: { username: adminUsername },
            create: {
                name: "Admin",
                username: adminUsername,
                password_hash: adminHash,
                role: RolesEnum.ADMIN,
                tenant_id: operationalTenant.id,
            },
            update: {
                name: "Admin",
                password_hash: adminHash,
                role: RolesEnum.ADMIN,
                tenant_id: operationalTenant.id,
            },
        });
        console.log("✓ ADMIN user is ready on operational tenant");

        // Create default system settings for operational tenant
        const settings = await prismaClient.system_settings.findUnique({
            where: { tenant_id: operationalTenant.id },
        });

        if (!settings) {
            console.log("📝 Creating system settings for operational tenant...");
            await prismaClient.system_settings.create({
                data: {
                    tenant_id: operationalTenant.id,
                    price_per_day: DEFAULT_PRICING_PER_DAY,
                    total_spots: DEFAULT_PARKING_SPOTS,
                },
            });
            console.log("✅ System settings created");
        } else {
            console.log("✓ System settings already exist");
        }

        // Create default layout for operational tenant
        const existingLayout = await prismaClient.parking_layout.findFirst({
            where: {
                tenant_id: operationalTenant.id,
                is_active: true,
            },
        });

        let activeLayout;
        if (!existingLayout) {
            console.log("📝 Creating default U-shaped layout for operational tenant...");
            const defaultLayouts = generateDefaultLayouts();
            const uShapeLayout = defaultLayouts[LayoutTypeEnum.U_SHAPE];

            activeLayout = await prismaClient.parking_layout.create({
                data: {
                    name: uShapeLayout.name,
                    layout_type: uShapeLayout.layout_type,
                    config: uShapeLayout.config as any,
                    total_spots: DEFAULT_PARKING_SPOTS,
                    tenant_id: operationalTenant.id,
                    is_active: true,
                },
            });
            console.log("✅ Default layout created");
        } else {
            console.log("✓ Default layout already exists");
            activeLayout = existingLayout;
        }

        // Create parking spots for operational tenant
        const existingSpots = await prismaClient.parking_spot.count({
            where: { tenant_id: operationalTenant.id },
        });

        if (existingSpots === 0) {
            console.log("📝 Creating parking spots for operational tenant...");
            const totalSpots = settings?.total_spots || DEFAULT_PARKING_SPOTS;

            const spotsData = Array.from({ length: totalSpots }, (_, i) => ({
                spot_number: i + 1,
                status: ParkingSpotStatusEnum.AVAILABLE,
                tenant_id: operationalTenant.id,
                layout_id: activeLayout.id,
            }));

            await prismaClient.parking_spot.createMany({
                data: spotsData,
            });

            console.log(`✅ Created ${totalSpots} parking spots`);
        } else {
            console.log(`✓ ${existingSpots} parking spots already exist`);
        }

        console.log("\n🎉 Database initialization complete!");
        console.log("\n📊 Hierarchy Summary:");
        console.log("├─ System Tenant (SYSTEM)");
        console.log("│  └─ Super Admin (manages all tenants)");
        console.log(`└─ ${DEFAULT_TENANT_NAME} (${DEFAULT_REGISTRATION_CODE.toUpperCase()})`);
        console.log(`   ├─ Admin (manages ${DEFAULT_TENANT_NAME})`);
        console.log("   └─ Parking spots & settings");
    } catch (err) {
        console.error("❌ Error initializing database:", err);
        throw err;
    }
}
