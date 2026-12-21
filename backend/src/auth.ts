import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import type { CookieOptions, Request, Response } from "express";
import { prisma } from "./prisma.js";

const SESSION_COOKIE = "ecommerce_session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });

  return `${salt}:${derivedKey.toString("hex")}`;
};

export const verifyPassword = async (
  password: string,
  storedHash: string
): Promise<boolean> => {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;

  const expected = Buffer.from(expectedHex, "hex");
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, expected.length, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });

  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DURATION_MS,
});

const hashSessionToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export const createSession = async (
  userId: string,
  response: Response
): Promise<void> => {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await prisma.session.create({
    data: {
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt,
    },
  });
  response.cookie(SESSION_COOKIE, token, cookieOptions());
};

export const destroySession = async (
  request: Request,
  response: Response
): Promise<void> => {
  const token = request.cookies?.[SESSION_COOKIE] as string | undefined;
  if (token) {
    await prisma.session.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
    });
  }
  response.clearCookie(SESSION_COOKIE, cookieOptions());
};

export const getSessionUserId = async (
  request: Request
): Promise<string | undefined> => {
  const token = request.cookies?.[SESSION_COOKIE] as string | undefined;
  if (!token) return undefined;

  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({ where: { tokenHash } });
  if (!session) return undefined;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({
      where: { id: session.id, expiresAt: { lte: new Date() } },
    });
    return undefined;
  }
  return session.userId;
};
