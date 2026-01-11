import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";

export async function registerService(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { name, serviceId, publicKey } = req.body as {
      name: string;
      serviceId: string;
      publicKey?: string;
    };

    if (!name || !serviceId) {
      return res
        .status(400)
        .json({ message: "name and serviceId are required" });
    }

    const existing = await prisma.service.findUnique({
      where: { serviceId },
    });

    if (existing) {
      return res
        .status(400)
        .json({ message: "Service with this serviceId already exists" });
    }

    const service = await prisma.service.create({
      data: {
        name,
        serviceId,
        publicKey,
      },
    });

    // JWKS URL this service should use to verify tokens from authy
    const jwksUrl = "/.well-known/jwks.json";

    return res.status(201).json({ service, jwksUrl });
  } catch (err) {
    next(err);
  }
}

export async function listServices(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const services = await prisma.service.findMany();
    return res.json({ services });
  } catch (err) {
    next(err);
  }
}


