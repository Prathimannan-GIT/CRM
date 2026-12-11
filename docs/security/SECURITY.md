# ZARA CRM — Security & Data Protection Architecture

1. **Password Security:** Passwords hashed with **Argon2id** (`@node-rs/argon2`, memoryCost 19456, timeCost 2, parallelism 1). Plaintext passwords are never stored or returned.
2. **Session & Token Rotation:** Short-lived JWT access tokens bound to PostgreSQL `sessions` records. Refresh tokens are SHA-256 hashed and rotated on every use; reuse of a rotated token revokes the entire session family.
3. **Multi-Factor Authentication:** RFC-6238 TOTP (`otplib`) with AES-256-GCM encrypted secrets (`mfa_settings`) and hashed single-use recovery codes.
4. **Brute-Force & Rate Limiting:** NestJS `ThrottlerGuard` plus sliding 15-minute `login_attempts` threshold lockout.
5. **Tenant Isolation Defense-in-Depth:**
   - Server-side `TenantRbacGuard` validates `X-Organization-Id` against `OrganizationMembership` (`ACTIVE`).
   - Record scopes (`ALL`, `BRANCH`, `DEPARTMENT`, `OWN`) constrain query results at the service layer.
   - PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`) binds `app.current_organization_id` via `PrismaService.withTenantContext`.
   - Platform Super Admins cannot access tenant CRM business data unless granted an explicit, expiring, audited `SupportAccessGrant`.
6. **File & Webhook Security:** MIME allowlist & 20MB upload cap, path traversal prevention, HMAC-SHA256 expiring signed download URLs, and HMAC-signed webhook payloads.
7. **AI Guardrails:** Prompt-injection pattern screening, strict RBAC entity filtering prior to context assembly, explicit confirmation requirement before sensitive actions, and usage auditing.
8. **Privacy & Trust Passport:** Explicit consent ledger (`customer_consents`) and GDPR/CCPA Data Subject Request workflows (`ACCESS`, `CORRECTION`, `EXPORT`, `DELETION` anonymization).

