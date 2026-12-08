# LawAuthority

A monorepo starter for an Indian legal-information platform.

## Stack
- `apps/web`: Next.js App Router, TypeScript, Tailwind CSS
- `apps/api`: Express.js, TypeScript, Mongoose, Zod
- MongoDB for application data
- JWT access token foundation; production deployment should use secure HttpOnly refresh cookies/session rotation
- Vitest + Supertest for API tests

## Quick start
1. Install Node.js 20+ (Node 22 LTS recommended) and MongoDB Atlas or local MongoDB.
2. Copy `apps/api/.env.example` to `apps/api/.env`; set `MONGODB_URI` and a long random `JWT_ACCESS_SECRET`.
3. Copy `apps/web/.env.example` to `apps/web/.env.local`.
4. From the repository root run `npm install`.
5. Run `npm run dev`.
6. Web: http://localhost:3000. API health: http://localhost:5000/api/v1/health.

## Important
This is a complete architectural starter and module scaffold, not a legally verified content database or an audited production system. Starter content endpoints are intentionally conservative. Before production: implement refresh-token rotation/revocation, email verification, password reset, rate limits at the edge, backups, monitoring, security review, accessibility checks, and legal editorial review. Never present generated or unverified legal content as authoritative advice.

## Workspace map
- `apps/web`: public pages, reusable UI, API client, typed DTOs, admin route scaffolds
- `apps/api`: routes, controllers, services, models, validation, middleware, config, tests
- `docs`: architecture, API conventions, data model and deployment checklist
