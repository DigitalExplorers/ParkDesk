import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma";
import { logger } from "../utils/logger";

const connectionString = process.env["DATABASE_URL"];

const createPrismaClient = () => {
    try {
        const adapter = new PrismaPg({ connectionString });
        return new PrismaClient({ adapter });
    } catch (error) {
        logger.fatal({ err: error }, "Failed to initialize Prisma Client");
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