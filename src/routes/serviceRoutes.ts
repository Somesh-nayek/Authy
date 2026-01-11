import { Router } from "express";
import { registerService, listServices } from "../controllers/serviceController.js";

export const ServiceRouter = Router();

ServiceRouter.post("/services/register", registerService);
ServiceRouter.get("/services", listServices);