import jwt, { SignOptions, Secret } from "jsonwebtoken";
import { config } from "../config/env.js";
import { getActiveSigningKey } from "./keyService.js";

export interface TokenPayload {
  sub: string;
  email?: string;
  roles?: string[];
  [key: string]: unknown;
}

export async function signToken(payload: TokenPayload): Promise<string> {
  const activeKey = await getActiveSigningKey();
  if (!activeKey) {
    throw new Error("No active signing key available");
  }

  const signOptions: SignOptions = {
    algorithm: "RS256",
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
    // cast to any to satisfy slightly narrower typings from jsonwebtoken
    expiresIn: config.jwt.expiresIn as unknown as any,
    keyid: activeKey.kid,
  };

  const token = jwt.sign(payload, activeKey.privateKey as Secret, signOptions);

  return token;
}

export function verifyToken(
  token: string,
  publicKey: string
): TokenPayload & jwt.JwtPayload {
  const decoded = jwt.verify(token, publicKey, {
    algorithms: ["RS256"],
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  }) as TokenPayload & jwt.JwtPayload;

  return decoded;
}

export function extractKidFromToken(token: string): string | undefined {
  const decoded = jwt.decode(token, { complete: true });
  if (!decoded || typeof decoded === "string") return undefined;
  const header = decoded.header as jwt.JwtHeader & { kid?: string };
  return header.kid;
}


