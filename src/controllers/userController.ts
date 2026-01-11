import { Request, Response, NextFunction } from "express";
import { validationResult } from "express-validator";
import {
  createUser,
  findUserByEmail,
  verifyPassword,
} from "../services/userService.js";
import { signToken } from "../services/jwtService.js";

export async function registerUser(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body as {
      email: string;
      password: string;
    };

    const existing = await findUserByEmail(email);
    if (existing) {
      return res
        .status(400)
        .json({ message: "User with this email already exists" });
    }

    const user = await createUser(email, password);

    return res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function loginUser(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body as {
      email: string;
      password: string;
    };

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = await signToken({
      sub: user.id,
      email: user.email,
    });

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (err) {
    next(err);
  }
}


