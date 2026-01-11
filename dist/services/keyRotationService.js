import { prisma } from "../lib/prisma.js";
import { config } from "../config/env.js";
import { generateKeyPair, getActiveSigningKey, storeKeyPair, } from "./keyService.js";
export async function rotateKeysIfNeeded() {
    const activeKey = await getActiveSigningKey();
    if (!activeKey) {
        const newKey = generateKeyPair();
        await storeKeyPair(newKey);
        return;
    }
    if (!activeKey.expiresAt) {
        return;
    }
    const now = new Date();
    const daysBeforeExpiryToRotate = Math.max(1, Math.floor(config.keys.rotationInterval / 3));
    const threshold = new Date(activeKey.expiresAt);
    threshold.setDate(threshold.getDate() - daysBeforeExpiryToRotate);
    if (now >= threshold) {
        const newKey = generateKeyPair();
        await storeKeyPair(newKey);
    }
}
export async function manualKeyRotation(deactivateOldKeys = false) {
    const newKey = generateKeyPair();
    await storeKeyPair(newKey);
    if (deactivateOldKeys) {
        await prisma.signingKey.updateMany({
            where: {
                kid: {
                    not: newKey.kid,
                },
                isActive: true,
            },
            data: { isActive: false },
        });
    }
}
