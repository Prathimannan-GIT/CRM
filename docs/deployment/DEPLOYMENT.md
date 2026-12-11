# ZARA CRM — Deployment & DevOps Architecture

## 1. Local & Containerized Deployment

- `docker-compose.yml` provisions:
  - `postgres` (`pgvector/pgvector:pg16` initialized via `infrastructure/docker/postgres-init.sql`)
  - `redis` (`redis:7-alpine`)
  - `api` (`infrastructure/docker/Dockerfile.api`)
  - `worker` (`infrastructure/docker/Dockerfile.worker`)
  - `web` (`infrastructure/docker/Dockerfile.web`)

## 2. Production AWS Blueprint (`infrastructure/aws/main.tf`)

- **Compute:** AWS ECS Fargate services (`api`, `web`, `worker`) behind HTTPS Application Load Balancer.
- **Database:** Amazon RDS PostgreSQL 16 (Multi-AZ, automated snapshots, `pgvector` extension enabled) + `prisma migrate deploy`.
- **Cache & Queues:** Amazon ElastiCache for Redis (`REDIS_ENABLED=true`).
- **Storage:** Private Amazon S3 bucket (`zara-crm-documents-*`) with versioning, AES-256 server-side encryption, and pre-signed expiring URLs.
- **Monitoring & Secrets:** AWS Secrets Manager for runtime secrets and CloudWatch Log Groups + ALB 5XX Metric Alarms.

## 3. Automated Backup & Restoration (`infrastructure/deployment/backup-restore.sh`)

```bash
DATABASE_URL="postgresql://..." ./infrastructure/deployment/backup-restore.sh backup ./backups
DATABASE_URL="postgresql://..." ./infrastructure/deployment/backup-restore.sh restore ./backups/zara_crm_YYYYMMDDTHHMMSSZ.sql.gz
```

## 4. CI/CD Pipeline (`.github/workflows/ci-cd.yml`)

1. Install dependencies & audit packages.
2. Generate Prisma Client, apply schema & RLS policies, seed test DB.
3. Typecheck, lint, run backend Jest/Supertest suite & frontend Vitest suite.
4. Build production `api`, `worker`, and `web` artifacts.
5. Deploy to `staging` on `develop`/`main`; require manual environment approval before `production` rollout.

