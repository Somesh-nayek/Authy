import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { getActiveSigningKey } from "./keyService.js";
export async function signToken(payload) {
    const activeKey = await getActiveSigningKey();
    if (!activeKey) {
        throw new Error("No active signing key available");
    }
    const signOptions = {
        algorithm: "RS256",
        issuer: config.jwt.issuer,
        audience: config.jwt.audience,
        // cast to any to satisfy slightly narrower typings from jsonwebtoken
        expiresIn: config.jwt.expiresIn,
        keyid: activeKey.kid,
    };
    const token = jwt.sign(payload, activeKey.privateKey, signOptions);
    return token;
}
export function verifyToken(token, publicKey) {
    const decoded = jwt.verify(token, publicKey, {
        algorithms: ["RS256"],
        issuer: config.jwt.issuer,
        audience: config.jwt.audience,
    });
    return decoded;
}
export function extractKidFromToken(token) {
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded || typeof decoded === "string")
        return undefined;
    const header = decoded.header;
    return header.kid;
}
