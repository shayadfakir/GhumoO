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
  // Use expiresIn option (seconds from now) — do NOT set exp manually in
  // the payload. Setting both causes jsonwebtoken to ignore/double-set exp.
  const secondsUntilExpiry = Math.max(
    1,
    Math.floor((input.expiresAt.getTime() - Date.now()) / 1000)
  );
  return jwt.sign(
    { sub: input.username, role: input.role },
    ENV.JWT_SECRET,
    { algorithm: "HS256", expiresIn: secondsUntilExpiry }
  );
}

export function verifyAccessToken(token: string): JwtClaims {
  return jwt.verify(token, ENV.JWT_SECRET, {
    algorithms: ["HS256"],
  }) as JwtClaims;
}
