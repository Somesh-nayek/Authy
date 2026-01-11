import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma.js";
const SALT_ROUNDS = 10;
export async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}
export async function verifyPassword(password, hash) {
    return bcrypt.compare(password, hash);
}
export async function createUser(email, password) {
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
        data: {
            email,
            password: passwordHash,
        },
        select: {
            id: true,
            email: true,
            createdAt: true,
            updatedAt: true,
        },
    });
    return user;
}
export async function findUserByEmail(email) {
    return prisma.user.findUnique({
        where: { email },
    });
}
export async function findUserById(id) {
    return prisma.user.findUnique({
        where: { id },
    });
}
