# API Reference (starter)
Base URL: `http://localhost:5000/api/v1`

## System
- `GET /health` — health check.

## Authentication
- `POST /auth/register` — `{ name, email, password }`
- `POST /auth/login` — `{ email, password }`, returns access token and safe user DTO.
- `GET /auth/me` — requires `Authorization: Bearer <accessToken>`.
- `POST /auth/logout` — starter acknowledgement; implement server-side session/token revocation for production.

## Public content
- `GET /articles?limit=10&page=1` — published articles only.
- `GET /articles/:slug` — published article.
- `GET /categories` — categories.
- `GET /legal-terms?limit=20&page=1` — published legal terms.
- `GET /acts?limit=20&page=1` — published acts.
- `GET /judgments?limit=20&page=1` — published judgments.

## Admin / author modules
Admin CRUD routes are scaffolded as a design target, not all wired in this starter. Add routes for draft creation, update, review, publication, source management and audit logs with server-side role and ownership checks before enabling the CMS in production.
