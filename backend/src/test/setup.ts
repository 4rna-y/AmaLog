import { PrismaClient } from "../generated/client/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { execSync } from "child_process";

// Monkey-patch to fix Prisma 7 + Bun 1.2+ + pg ERR_INVALID_ARG_TYPE bug
const originalByteLength = Buffer.byteLength;
Buffer.byteLength = function(str: any, ...args: any[]) {
    if (typeof str === 'object' && str !== null && !Buffer.isBuffer(str) && !(str instanceof ArrayBuffer)) {
        str = String(str);
    }
    return originalByteLength(str, ...args);
} as any;

const originalWrite = Buffer.prototype.write;
Buffer.prototype.write = function(str: any, ...args: any[]) {
    if (typeof str === 'object' && str !== null && !Buffer.isBuffer(str) && !(str instanceof ArrayBuffer)) {
        str = String(str);
    }
    return originalWrite.call(this, str, ...args);
} as any;

const testDatabaseUrl = process.env.DATABASE_URL || "postgresql://user:postgres@db:5432/mydb_test";
process.env.DATABASE_URL = testDatabaseUrl;
process.env.ADMIN_EMAIL = "admin@example.com";
process.env.JWT_SECRET = "test-secret";

const testPool = new pg.Pool({ connectionString: testDatabaseUrl });
const testAdapter = new PrismaPg(testPool);

export const testPrisma = new PrismaClient({ adapter: testAdapter });

export async function setupTestDatabase() {
    try {
        execSync(`DATABASE_URL=${testDatabaseUrl} bun x prisma db push`, {
            stdio: "inherit"
        });
        console.log("Test database setup completed");
    } catch (error) {
        console.error("Failed to setup test database:", error);
        throw error;
    }
}

export async function cleanupTestDatabase() {
    try {
        await testPrisma.blogUpdateContent.deleteMany();
        await testPrisma.blogUpdate.deleteMany();
        await testPrisma.blog.deleteMany();
        await testPrisma.contact.deleteMany();
        await testPrisma.keyValuePair.deleteMany();
        await testPrisma.repository.deleteMany();
        console.log("Test database cleaned up");
    } catch (error) {
        console.error("Failed to cleanup test database:", error);
        throw error;
    }
}

export async function disconnectTestDatabase() {
    await testPrisma.$disconnect();
    await testPool.end();
}
