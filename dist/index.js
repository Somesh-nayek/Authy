import express from "express";
import cors from "cors";
import { config } from "./config/env.js";
import { UserRouter } from "./routes/userRoutes.js";
import { ServiceRouter } from "./routes/serviceRoutes.js";
import { JwksRouter } from "./routes/jwksRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { initializeKeys } from "./services/keyService.js";
import { rotateKeysIfNeeded } from "./services/keyRotationService.js";
import { waitForDb } from "./lib/waitFordb.js";
import { isReady, markReady } from "./utils/readiness.js";
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
// Health check endpoint
app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "ok",
        message: "Server is running",
        timestamp: new Date().toISOString(),
    });
});
app.get("/ready", (_req, res) => {
    if (!isReady()) {
        return res.status(503).json({
            status: "not ready"
        });
    }
    res.status(200).json({
        status: "ready"
    });
});
// Core routes
app.use("/user", UserRouter);
app.use("/", ServiceRouter);
app.use("/", JwksRouter);
// Error handler (last middleware)
app.use(errorHandler);
async function start() {
    await waitForDb();
    // Ensure at least one signing key exists
    await initializeKeys();
    // Simple key rotation check on startup (can be moved to a scheduled job)
    await rotateKeysIfNeeded();
    markReady();
    const port = config.server.port;
    app.listen(port, () => {
        console.log(`Authy server is running on port ${port}`);
    });
}
process.on("unhandledRejection", (err) => {
    console.error("Unhandled rejection:", err);
    process.exit(1);
});
process.on("uncaughtException", (err) => {
    console.error("Uncaught exception:", err);
    process.exit(1);
});
void start();
