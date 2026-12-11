# ZARA CRM — Environment Variables Reference

Copy `.env.example` to `.env` before running locally. Never commit `.env` or real secrets.

| Variable | Purpose | Default / Example |
|---|---|---|
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `PORT` | NestJS API port | `4000` |
| `NEXT_PUBLIC_API_URL` | Frontend REST API base URL | `http://localhost:4000/api/v1` |
| `NEXT_PUBLIC_WS_URL` | Frontend Socket.IO server URL | `http://localhost:4000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://zara_admin:zara_dev_password@127.0.0.1:5433/zara_crm` |
| `REDIS_ENABLED` | Enable Redis/BullMQ (`true` in Docker/AWS, `false` for local DB fallback) | `false` |
| `REDIS_URL` | Redis connection URI | `redis://127.0.0.1:6379` |
| `JWT_ACCESS_SECRET` | Signing secret for short-lived access JWTs | `replace-in-prod` |
| `JWT_REFRESH_SECRET` | Secret for refresh token issuance | `replace-in-prod` |
| `FILE_SIGNING_SECRET` | HMAC secret for expiring local signed file URLs | `replace-in-prod` |
| `ENCRYPTION_KEY` | Key used for AES-256-GCM encryption of MFA/integration secrets | `replace-in-prod` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:3000` |
| `STORAGE_DRIVER` | `local` or `s3` | `local` |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | S3-compatible object storage configuration | Optional |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email delivery relay (sandbox logs when unset) | Optional |
| `AI_DEFAULT_PROVIDER`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` | AI orchestration provider credentials | `deterministic` |
| `STRIPE_SECRET_KEY`, `RAZORPAY_KEY_ID`, `TWILIO_ACCOUNT_SID`, `WHATSAPP_ACCESS_TOKEN` | Payment & communication adapters (sandbox/awaiting config when unset) | Optional |

