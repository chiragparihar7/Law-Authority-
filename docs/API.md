# API Reference (starter)
Base URL: `http://localhost:5000/api/v1`

## System
- `GET /health` — health check.

## Authentication
- Public self-registration is disabled. Accounts are created by administrators (`apps/api/src/scripts/createAdmin.ts`).
- `POST /auth/admin/login` — staff sign-in used by the admin panel.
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
All admin routes require `Authorization: Bearer <accessToken>` and check the role server-side.

- `/admin/articles`, `/admin/judgments`, `/admin/acts`, `/admin/legal-terms` — list, get, create, update, delete. Edits never change `status`. A legally material edit bumps `contentVersion`; it withdraws an approval, and on published content it is refused with `409 PUBLISHED_CONTENT_LOCKED`.
- Legal-review workflow on each of those collections:
  - `POST /:id/submit` — author (own content), editor, admin. From draft, rejected or approved.
  - `POST /:id/approve` — **reviewer only**. Body `{ contentVersion, note? }`; must match the current version.
  - `POST /:id/reject` — **reviewer only**. Body `{ contentVersion, reason }` (reason at least 10 characters).
  - `POST /:id/publish` — editor, admin. Only from `approved` with an approval bound to the current version and content hash, and only when publish requirements are met (article: at least one source; judgment: source URL; act: official source URL).
  - `POST /:id/unpublish`, `/archive`, `/restore` — editor, admin.
  - `GET /:id/reviews` — append-only review history.
- `/admin/sources` — `GET /` (search, pagination), `GET /:id`, `POST /` (author, editor, admin), `PATCH /:id` (editor, admin). No delete. Title, URL and type cannot change while approved or published articles cite the source (`409 SOURCE_IN_USE`).

List endpoints return pagination in `meta`: `{ page, limit, total, totalPages }`.
