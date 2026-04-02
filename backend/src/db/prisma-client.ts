import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma";

const connectionString = process.env["DATABASE_URL"];

const createPrismaClient = () => {
    try {
        const adapter = new PrismaPg({ connectionString });
        return new PrismaClient({ adapter });
    } catch (error) {
        console.error("❌ Failed to initialize Prisma Client:", error);
        process.exit(1);
    }
};

export const prismaClient = createPrismaClient();

// Graceful shutdown
process.on("SIGINT", async () => {
    await prismaClient.$disconnect();
    process.exit(0);
});

process.on("SIGTERM", async () => {
    await prismaClient.$disconnect();
    process.exit(0);
});