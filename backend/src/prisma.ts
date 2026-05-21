import { PrismaClient } from "./generated/client/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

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

const connectionString = process.env.DATABASE_URL;

const globalInst = global as unknown as { prisma: PrismaClient };

export const prisma = globalInst.prisma || new PrismaClient({ adapter: new PrismaPg(connectionString) });

if (process.env.NODE_ENV !== "production") globalInst.prisma = prisma;
