# Civiq

Civiq is a production-oriented civic issue reporting and operations platform with citizen reporting, officer workflows, admin analytics, realtime notifications, geo-spatial maps, S3-compatible uploads, and a local FastAPI/PyTorch ML service.

## Services

- `apps/web`: Next.js App Router frontend with TypeScript, Tailwind, TanStack Query, React Hook Form, Zod, Leaflet, and Recharts.
- `apps/api`: Express TypeScript API with Prisma, PostgreSQL, JWT refresh sessions, RBAC, Socket.IO, S3-compatible uploads, rate limiting, validation, logging, and analytics.
- `ml-service`: FastAPI service with local PyTorch CNN training/inference, OpenCV preprocessing, TF-IDF duplicate detection, and scikit-learn severity prediction.

## Quick Start

1. Copy environment defaults:

```bash
cp .env.example .env
```

2. Install Node dependencies:

```bash
npm install
```

3. Install Python dependencies:

```bash
python3 -m venv ml-service/.venv
source ml-service/.venv/bin/activate
pip install -r ml-service/requirements.txt
```

4. Start infrastructure:

```bash
docker compose up -d postgres minio create-bucket
```

5. Run database migrations and seed real development accounts:

```bash
npm run db:migrate
npm run db:seed
```

6. Start services:

```bash
uvicorn app.main:app --app-dir ml-service --reload --port 8000
npm run dev -w apps/api
npm run dev -w apps/web
```

## Seed Accounts

- Super admin: `admin@civiq.local` / `CiviqAdmin#2026`
- Officer: `roads.officer@civiq.local` / `CiviqOfficer#2026`
- Citizen: `citizen@civiq.local` / `CiviqCitizen#2026`

## Production Notes

- Replace all JWT and SMTP secrets.
- Use managed PostgreSQL and object storage or run the included Docker stack.
- Train ML artifacts before depending on image classification in production:

```bash
python -m app.training.train_classifier --data-dir ml-service/datasets/images --output-dir ml-service/artifacts
python -m app.training.train_severity --output-dir ml-service/artifacts
```
# civiq
