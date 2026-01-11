import { generateKeyPairSync, randomBytes } from "crypto";
import { prisma } from "../lib/prisma.js";
import { config } from "../config/env.js";

type KeyPair = {
    publicKey: string;
    privateKey: string;
    kid: string;
}

export function generateKeyPair(keySize: number = 2048) {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { 
        modulusLength: keySize, 
        publicKeyEncoding: { type: "spki", format: "pem" }, 
        privateKeyEncoding: { type: "pkcs8", format: "pem" } 
    });
    const randomString = randomBytes(8).toString("hex");
    return {
        kid: `key_${Date.now()}_${randomString}`,
        publicKey,
        privateKey
    };
}
export async function storeKeyPair(keyPair: KeyPair) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + config.keys.rotationInterval)
    const data = {
        kid: keyPair.kid,
        publicKey: keyPair.publicKey,
        privateKey: keyPair.privateKey,
        expiresAt: expiresAt
    }
    const response = await prisma.signingKey.create({ data: data });
    return response;
}
export async function getActiveSigningKey() {
    const now = new Date();
    const activeKey = await prisma.signingKey.findFirst({
        where: {
            AND: [
                { isActive: true },
                {
                    OR: [
                        { expiresAt: null },
                        { expiresAt: { gt: now } },
                    ]
                }
            ]
        },
        orderBy: {
            createdAt: "desc"
        }
    });
    return activeKey;
}
export async function getPublicKeyByKid(kid: string) {
    const key = await prisma.signingKey.findUnique({
        where: {
            kid: kid
        }
    });
    return key;
}
export async function getAllActivePublicKeys() {
    const now = new Date();
    const activeKeys = await prisma.signingKey.findMany({
        where: {
            AND: [
                { isActive: true },
                {
                    OR: [
                        { expiresAt: null },
                        { expiresAt: { gt: now } }
                    ]
                }
            ]
        },
        select: {
            kid: true,
            publicKey: true,
            algorithm: true
        }
    });
    return activeKeys;
}
export async function deactivateKey(kid: string) {
    await prisma.signingKey.update({where:{kid:kid},data:{isActive:false}});
    return;
}

export async function initializeKeys() {
    const activeKey = await getActiveSigningKey();
    if(!activeKey){
        const newKey = generateKeyPair();
        const storedKey = await storeKeyPair(newKey);
        return storedKey;
    }
    return activeKey;
}
