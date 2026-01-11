import dotenv from "dotenv";
dotenv.config();
export const config = {
    database: {
        url: process.env.DATABASE_URL || "",
    },
    jwt: {
        issuer: process.env.JWT_ISSUER || "authy",
        audience: process.env.JWT_AUDIENCE || "authy-services",
        expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    },
    server: {
        port: parseInt(process.env.PORT || "3000", 10),
    },
    keys: {
        rotationInterval: parseInt(process.env.KEY_ROTATION_INTERVAL || "30", 10),
    }
};
