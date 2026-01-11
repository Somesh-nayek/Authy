import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string) {
    super(message, 401);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string) {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404);
  }
}

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Prisma errors (basic code check without tight type dependency)
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "P2002") {
      return res.status(400).json({ message: "Unique constraint violation" });
    }
    if (code === "P2025") {
      return res.status(404).json({ message: "Resource not found" });
    }
  }

  // JWT errors
  if (err instanceof jwt.JsonWebTokenError) {
    return res.status(401).json({ message: "Invalid token" });
  }

  if (err instanceof jwt.TokenExpiredError) {
    return res.status(401).json({ message: "Token expired" });
  }

  console.error(err);
  return res.status(500).json({ message: "Internal server error" });
}


