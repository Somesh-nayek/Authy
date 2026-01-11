import { Request, Response, NextFunction } from "express";
import { extractKidFromToken, TokenPayload, verifyToken } from "../services/jwtService.js";
import { getPublicKeyByKid } from "../services/keyService.js";

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export async function verifyTokenMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing or invalid Authorization header" });
    }

    const token = authHeader.substring("Bearer ".length);
    const kid = extractKidFromToken(token);
    if (!kid) {
      return res.status(401).json({ message: "Token missing key id (kid)" });
    }

    const signingKey = await getPublicKeyByKid(kid);
    if (!signingKey || !signingKey.isActive) {
      return res.status(401).json({ message: "Signing key not found or inactive" });
    }

    const decoded = verifyToken(token, signingKey.publicKey);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export {};


