# TransitFlow Transportation Management System

TransitFlow is an enterprise-grade control tower that orchestrates air, sea, rail, and road logistics. The platform delivers real-time shipment tracking, AI-assisted optimization, automated compliance, and an extensible data model via custom fields.

## Tech Stack

- **Frontend:** Next.js (App Router), React 18, TypeScript, Tailwind CSS, React Query, Zustand
- **Backend:** Serverless REST APIs under `/api/v1` using Prisma (PostgreSQL), Mongoose (MongoDB), BullMQ (Redis), JSON Web Tokens, Zod validation
- **Data Stores:** PostgreSQL (core records), MongoDB (tracking events), Redis (job orchestration)
- **Auth:** JWT bearer tokens enforced through middleware (placeholder OAuth2/SAML hooks can be added)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and adjust connection strings and secrets:

```bash
cp .env.example .env.local
```

Required services:

- PostgreSQL with credentials matching `DATABASE_URL`
- MongoDB for tracking events (`MONGODB_URI`)
- Redis instance for BullMQ queues (`REDIS_URL`)
- Strong `JWT_SECRET`

### 3. Apply database schema

```bash
npx prisma migrate dev --name init
```

### 4. Run development server

```bash
npm run dev
```

Open `http://localhost:3000` and authenticate using credentials created through `POST /api/v1/auth/register`.

### 5. Tests & linting

```bash
npm run lint
npm test
```

## API Overview

- `POST /api/v1/auth/register` – create user accounts
- `POST /api/v1/auth/login` – issue JWT for subsequent requests
- CRUD operations for orders, shipments, carriers, inventory, and custom fields
- `POST /api/v1/optimization` – enqueue AI optimization jobs
- `GET/POST /api/v1/tracking-events` – Mongo-backed shipment telemetry

All non-auth routes require a bearer token. The middleware injects decoded user metadata via the `x-auth-user` header for downstream handlers.

## Project Structure

```
app/                 # Next.js routes, including REST handlers
components/          # Shared UI building blocks
lib/                 # Database, auth, and queue helpers
models/              # Mongoose models
prisma/              # Prisma schema
store/               # Zustand stores
utils/               # Client helpers and analytics utilities
```

## Deployment

The app targets Vercel and other serverless environments:

1. Ensure managed PostgreSQL, MongoDB, and Redis services are reachable.
2. Set environment variables in the hosting provider.
3. Build the project locally with `npm run build`.
4. Deploy via Vercel CLI (`vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-70f3fc75`).

## Extensibility Notes

- Extend OAuth2/SAML in `lib/auth.ts` and NextAuth-compatible routes.
- Introduce background workers listening to BullMQ queues for optimization and tracking ingest.
- Configure WebSocket/SSE bridges to broadcast tracking events to the dashboard.

---

Built autonomously to deliver an intelligent, multimodal transportation management experience.
