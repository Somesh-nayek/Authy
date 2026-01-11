import { Router } from "express";
import { body } from "express-validator";
import { loginUser, registerUser } from "../controllers/userController.js";
export const UserRouter = Router();
const emailValidator = body("email").isEmail().withMessage("Invalid email");
const passwordValidator = body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number");
UserRouter.post("/register", [emailValidator, passwordValidator], registerUser);
UserRouter.post("/login", [emailValidator, passwordValidator], loginUser);
