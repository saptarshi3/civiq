# Civiq Phase Delivery Log

Each phase is integrated with the previous phases through shared environment variables, Prisma relations, API contracts, and frontend service clients.

## Phase 1: Project Setup and Architecture

Objective: establish a maintainable monorepo with independent web, API, ML, and infrastructure boundaries.

Directory structure: `apps/web`, `apps/api`, `ml-service`, `infra`, `docs`.

Setup: install workspace dependencies with `npm install`, create `.env` from `.env.example`.

Testing: `npm run lint`, `npm run build`.

Integration check: root scripts orchestrate both Node workspaces and Docker wires all services.

## Phase 2: Authentication System

Objective: provide secure citizen, officer, and admin authentication.

Implementation: Express auth routes issue JWT access tokens and persistent hashed refresh tokens. React auth provider persists sessions and refreshes credentials.

Testing: API auth tests cover signup, login, refresh, and protected route access.

Integration check: frontend protected layouts call `/auth/me`; API RBAC middleware uses the same role model as Prisma.

## Phase 3: Database Schema and Prisma Models

Objective: normalize civic operations data.

Implementation: Prisma models include users, profiles, departments, complaints, images, updates, assignments, notifications, escalation rules, refresh tokens, and audit logs.

Testing: run `npm run db:migrate -w apps/api` and `npm run prisma:seed -w apps/api`.

Integration check: API repositories use Prisma relations directly; dashboards aggregate from real complaint records.

## Phase 4: Complaint Submission System

Objective: allow citizens to submit geo-tagged complaints and track status.

Implementation: validated complaint routes create complaints, attach uploaded image keys, call ML analysis, notify admins, and broadcast realtime events.

Testing: submit a complaint from `/citizen/report` after logging in as a citizen.

Integration check: created complaints appear in citizen history, admin table, officer queues after assignment, and analytics.

## Phase 5: Image Upload System

Objective: securely store complaint and resolution images.

Implementation: API validates mime type and size, compresses client-side previews, and uploads binaries to S3-compatible storage.

Testing: drag images into the report form and verify returned object URLs reference the configured bucket.

Integration check: complaint images are persisted in `complaint_images` and rendered in complaint detail views.

## Phase 6: Map Integration

Objective: visualize civic issues geographically.

Implementation: Leaflet maps render live complaint markers with status/category filters and density overlays computed from complaint coordinates.

Testing: create complaints with browser geolocation and inspect `/citizen/complaints` or `/admin`.

Integration check: map components consume the same complaint API used by tables.

## Phase 7: Admin Dashboard

Objective: provide professional operations management.

Implementation: admin dashboard combines analytics cards, trend charts, workload tables, searchable complaint table, assignment controls, and map overview.

Testing: log in as super admin and exercise sorting, search, status changes, and assignment.

Integration check: all controls call API routes with RBAC enforcement.

## Phase 8: Role-Based Permissions

Objective: enforce role boundaries across frontend and backend.

Implementation: JWT claims include roles; middleware checks route-level permissions and repository queries scope data.

Testing: attempt admin routes with citizen credentials and verify `403`.

Integration check: navigation and API permissions derive from the same role enum.

## Phase 9: Realtime Infrastructure

Objective: push operational changes instantly.

Implementation: Socket.IO broadcasts complaint, assignment, and notification events to role and user rooms.

Testing: open admin and citizen sessions, then update complaint status.

Integration check: TanStack Query invalidates affected queries when websocket events arrive.

## Phase 10: Analytics System

Objective: produce truthful civic performance analytics.

Implementation: analytics routes aggregate real PostgreSQL records by status, category, department, area, and resolution time.

Testing: seed and submit complaints, then compare dashboard counts with database rows.

Integration check: charts and KPIs use `/analytics/overview` only.

## Phase 11: Notification System

Objective: keep citizens, officers, and admins informed.

Implementation: in-app notifications persist to PostgreSQL, publish realtime updates, and pass through a pluggable email provider.

Testing: assignment and status updates create notifications visible in the notification center.

Integration check: notification count updates through websocket events.

## Phase 12: ML Microservice Architecture

Objective: run local AI without external inference APIs.

Implementation: FastAPI exposes classification, duplicate detection, and severity endpoints using local artifacts.

Testing: `pytest ml-service` and `curl http://localhost:8000/health`.

Integration check: API complaint service calls ML endpoints and stores analysis output.

## Phase 13: Dataset Preprocessing Pipeline

Objective: convert raw civic image datasets into normalized tensors.

Implementation: OpenCV preprocessing handles resize, contrast normalization, blur detection, augmentation-ready transformations, and dataset validation.

Testing: run classifier training with a folder-per-class dataset.

Integration check: the same preprocessing module is imported by training and inference.

## Phase 14: AI Image Classification Model

Objective: classify potholes, garbage, water leakage, streetlights, and drainage issues.

Implementation: a PyTorch CNN trains locally and saves `image_classifier.pt` plus `classes.json`.

Testing: `python -m app.training.train_classifier --data-dir ml-service/datasets/images --output-dir ml-service/artifacts`.

Integration check: `/classify-image` rejects untrained deployments with `503` instead of faking predictions.

## Phase 15: Duplicate Complaint Detection System

Objective: detect likely duplicate reports.

Implementation: combines TF-IDF cosine similarity, OpenCV image histogram similarity, and haversine geo-distance into a confidence score.

Testing: call `/detect-duplicates` with nearby complaint candidates.

Integration check: complaint creation stores duplicate confidence and linked candidate IDs in metadata.

## Phase 16: Severity Prediction Engine

Objective: predict low, medium, high, or critical severity.

Implementation: scikit-learn severity model blends text/category features with density and image signal features; a deterministic baseline can be trained locally from seed labels.

Testing: train with `python -m app.training.train_severity --output-dir ml-service/artifacts`.

Integration check: complaint creation uses ML severity when available while allowing officer/admin override.

## Phase 17: Frontend AI Integration

Objective: surface AI assistance without replacing human review.

Implementation: report form displays predicted category/severity and duplicate warnings after image and location selection.

Testing: submit reports with similar text and nearby coordinates.

Integration check: AI suggestions are persisted as complaint metadata and shown to admins.

## Phase 18: Dockerization

Objective: run the full stack consistently.

Implementation: Dockerfiles build web, API, and ML services; Compose provisions PostgreSQL and MinIO.

Testing: `docker compose up --build`.

Integration check: services communicate through internal hostnames and health endpoints.

## Phase 19: Testing and QA

Objective: verify critical flows and contracts.

Implementation: Vitest covers API services and frontend utility contracts; Pytest covers ML scoring behavior.

Testing: `npm test`, `pytest ml-service`.

Integration check: tests cover auth, RBAC, complaint creation, analytics aggregation, and ML endpoint contracts.

## Phase 20: Production Deployment

Objective: deploy to Vercel plus Railway/Render-compatible services.

Implementation: environment variables are explicit, server builds are standalone, migrations run before API start, and ML artifacts mount as a volume.

Testing: smoke-test `/health`, `/auth/me`, `/analytics/overview`, and ML `/health` after deploy.

Integration check: production origins, JWT secrets, object storage, SMTP, and database URLs are required at boot.
