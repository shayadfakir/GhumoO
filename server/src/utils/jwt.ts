import jwt from "jsonwebtoken";
import { ENV } from "../config/env.js";

export type JwtClaims = {
  sub: string;
  role: string;
  iat: number;
  exp: number;
};

export function createAccessToken(input: {
  username: string;
  role: string;
  expiresAt: Date;
}): string {
  // jsonwebtoken accepts seconds since epoch; when passing Date we compute ourselves
  const exp = Math.floor(input.expiresAt.getTime() / 1000);
  const iat = Math.floor(Date.now() / 1000);
  return jwt.sign(
    { sub: input.username, role: input.role, iat, exp },
    ENV.JWT_SECRET,
    { algorithm: "HS256" }
  );
}

export function verifyAccessToken(token: string): JwtClaims {
  return jwt.verify(token, ENV.JWT_SECRET, {
    algorithms: ["HS256"]
  }) as JwtClaims;
}

