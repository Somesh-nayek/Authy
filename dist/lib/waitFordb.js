import { prisma } from "./prisma.js";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function waitForDb(maxRetries = 10, delayMs = 2000) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            await prisma.$queryRaw `SELECT 1`;
            console.log("✅ Database connected");
            return;
        }
        catch (err) {
            console.log(`⏳ Waiting for database... (${attempt}/${maxRetries})`);
            await sleep(delayMs);
        }
    }
    throw new Error("❌ Database not reachable after retries");
}
