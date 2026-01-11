import { Router, Request, Response, NextFunction } from "express";
import { getAllActivePublicKeys } from "../services/keyService.js";
import { pemToJwk } from "../utils/jwkConverter.js";

export const JwksRouter = Router();

JwksRouter.get(
  "/.well-known/jwks.json",
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const keys = await getAllActivePublicKeys();
      const jwks = keys.map((key) => pemToJwk(key.publicKey, key.kid));
      return res.json({ keys: jwks });
    } catch (err) {
      next(err);
    }
  }
);


