# 🔒 GhumoO — Security Architecture & Threat Model

This document outlines the security controls, validation pipelines, and architectural guardrails implemented across the GhumoO platform.

---

## 1. Authentication & Session Management

- **Password Hashing**: Passwords are never stored in plaintext. They are hashed using **`bcryptjs`** with a work factor of 10 salt rounds before persistence.
- **JSON Web Tokens (JWT)**:
  - Tokens are signed with **HS256** using an environment secret (`JWT_SECRET`).
  - Tokens carry an explicit expiration (`TOKEN_EXPIRE_MINUTES`, default 60–120 minutes) and issuer timestamp.
  - In production, server initialization halts if `JWT_SECRET` is left as default or shorter than 16 characters (`validateProductionSecrets()`).
- **Token Storage**:
  - Frontend client stores tokens in browser `localStorage`.
  - Global `401 Unauthorized` interceptor automatically flushes expired tokens and navigates users to the login flow.

---

## 2. Authorization & Data Isolation

- **Horizontal Privilege Escalation Prevention (IDOR Protection)**:
  - Every resource mutation (`PUT /trips/:id`, `DELETE /trips/:id`, `PUT /itinerary/:id`, `POST /itinerary/:id/recalculate`, `POST /itinerary/:id/regenerate-day`, `DELETE /itinerary/:id`) validates that the requesting user (`req.user.username`) matches the resource's owner (`doc.userId`).
  - Cross-user modifications are rejected with `403 Forbidden` or `404 Not Found`.
- **Role-Based Access**:
  - Roles (`traveler`, `admin`) are encoded into JWT claims and validated on administrative routes.

---

## 3. Network & Transport Security

- **Strict HTTP Headers (`helmet`)**:
  - `X-Content-Type-Options: nosniff` (Prevents MIME-sniffing vulnerabilities).
  - `X-Frame-Options: SAMEORIGIN` / `DENY` (Prevents clickjacking).
  - `Strict-Transport-Security` (HSTS enabled in production).
  - `X-XSS-Protection: 1; mode=block`.
  - Removal of `X-Powered-By` header to prevent server fingerprinting.
- **Cross-Origin Resource Sharing (CORS)**:
  - Restricted to an explicit allowlist defined in `ENV.CORS_ORIGINS`.
  - Credentials (`credentials: true`) are restricted exclusively to allowed origins.

---

## 4. Input Sanitization & Injection Defense

- **NoSQL Injection Neutralization**:
  - `sanitizeMongoInput` middleware recursively strips keys starting with `$` or containing `.` from `req.body`, `req.query`, and `req.params`.
  - Neutralizes MongoDB operator injection attacks such as `{"username": {"$gt": ""}}`.
- **Schema Validation**:
  - ML FastAPI microservice validates all payloads using strict **Pydantic v2** models (`Field(..., ge=..., le=...)`, custom field validators checking non-empty and stripped strings).
  - Malformed requests are rejected with `422 Unprocessable Entity` before reaching inference pipelines.
- **Request Size Limiting**:
  - JSON body parser strictly capped at 2MB (`express.json({ limit: "2mb" })`) to prevent memory exhaustion attacks.

---

## 5. Denial-of-Service & Brute-Force Mitigation

- **Layered Rate Limiting (`express-rate-limit`)**:
  - **Auth Limiter**: `/login` and `/register` capped at **25 attempts per 15-minute window** per IP.
  - **API Limiter**: General API routes capped at **200 requests per minute** per IP.
  - **ML Proxy Limiter**: Heavy inference proxy endpoints capped at **60 requests per minute** per IP.
- **Gateway Timeouts**:
  - 25-second server timeout middleware prevents connection holding and resource starvation.

---

## 6. Information Leakage Prevention

- **Error Masking in Production**:
  - When `NODE_ENV === "production"`, stack traces and internal database errors are suppressed from API responses:
    ```json
    { "error": "An unexpected internal server error occurred." }
    ```
  - Full diagnostic logs are retained securely on the server without logging credentials, passwords, or raw tokens.
- **Zero Secrets in Frontend**:
  - Frontend repository contains no private API keys or database connection strings.
  - Only public parameters (`VITE_API_URL`) are exposed to client bundles.
