# LawAuthority — System Design

## 1. Product boundaries
LawAuthority is an informational legal research and publishing platform. It is not a substitute for a qualified lawyer. All statutes, amendments, case law and legal interpretations must be source-attributed, jurisdiction-tagged, reviewed, and versioned.

## 2. Logical architecture
Browser → Next.js web application → versioned Express REST API → service layer → Mongoose models → MongoDB.
Supporting services: object storage/CDN for media, SMTP provider for email, managed logging/monitoring, and (later) a search engine/vector database behind a dedicated adapter.

## 3. Monorepo
- `apps/web`: public content pages and protected admin UI.
- `apps/api`: API boundary, validation, authentication, authorization, business rules and persistence.
- `docs`: system design and operations.
- Shared package extraction can be added later for shared schemas/types; keep API DTOs separate initially to avoid coupling browser bundles to server code.

## 4. Main domains
- Identity: User, Session (recommended production addition), roles and permissions.
- Publishing: Article, Category, Tags, editorial status, review metadata.
- Legal research: Act, Section, Judgment, LegalTerm, Source.
- Operations: AuditLog, ingestion jobs and content revision history (planned production additions).

## 5. Roles and lifecycle
Reader: read published content. Author: create/edit own drafts. Reviewer: review and return content. Editor: publish approved content. Admin: manage users and platform configuration.
Draft → submitted → in_review → approved → published → archived. Every legal content record should have source references, jurisdiction, effective/decision dates as relevant, reviewedBy, reviewedAt, updatedAt and a revision trail. This starter uses simplified statuses; expand them before multi-person editorial use.

## 6. MongoDB collections
- `users`: name, email (normalized unique index), passwordHash, role, status, timestamps.
- `articles`: title, slug (unique), excerpt, body, category ref, tags, status, author/reviewer refs, source refs, SEO fields, publishedAt, timestamps.
- `categories`: name, slug unique, description, type.
- `acts`: title, shortTitle, actNumber, year, jurisdiction, status, officialSourceUrl, enactmentDate, effectiveFrom, amendments metadata.
- `sections`: act ref, sectionNumber, heading, text, notes, source refs, version/effective dates; compound index `{act:1, sectionNumber:1}`.
- `judgments`: title, court, caseNumber, citation, decisionDate, bench, summary, judgmentText/source URL, neutral citation, status.
- `legalterms`: term, slug, definition, language, source refs, status.
- `sources`: title, publisher, URL, sourceType, accessedAt, reliability notes.
- `sessions` and `auditlogs`: recommended before production for revocation and accountability.

## 7. API conventions
Base path `/api/v1`. JSON request/response. Use consistent errors: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] } }`. Public endpoints only return published/approved records. Admin routes must require authentication and role checks. Add pagination with bounded `limit`, deterministic sort, and allow-listed filters. Do not expose Mongoose documents directly in sensitive user endpoints.

## 8. Security
- Hash passwords with bcrypt; never store plaintext.
- Validate every input with Zod and reject unknown fields.
- Set Helmet, strict CORS allowlist, JSON body size limits, request IDs, centralized errors.
- Use short-lived access tokens and production-grade refresh-token rotation in HttpOnly Secure SameSite cookies; this scaffold's bearer-token login is starter-only.
- Apply rate limiting to login, search, contact forms and write routes.
- Enforce role/ownership checks in services, not just UI.
- Keep secrets server-side; use least-privilege database credentials and TLS.
- Audit privileged changes. Back up database and test restore.
- Legal records must retain source URLs, source access date and editorial review state.

## 9. SEO and accessibility
Use server-rendered metadata, canonical URLs, structured data only when valid, descriptive titles, sitemap/robots, internal linking, breadcrumbs and accessible semantic markup. Never add fake ratings, legal credentials, or unverified schema fields. Add pagination/canonical rules to prevent duplicate URLs.

## 10. Deployment topology
- Web: Vercel or equivalent Node hosting.
- API: Render/Fly.io/AWS or equivalent Node host.
- Database: MongoDB Atlas with network allowlist and least-privilege user.
- Media: Cloudinary/S3-compatible storage.
- DNS: `lawauthority.example` and `api.lawauthority.example` (replace with actual domain).
- Configure production CORS to exact web origin, HTTPS everywhere, secrets through host environment settings, health checks and backups.

## 11. Implementation stages
1. Foundation, env validation, health checks, CI and lint.
2. Authentication/session lifecycle, role permissions and audit log.
3. Public article/category/legal-term APIs and pages.
4. Acts, sections and judgment ingestion/review workflows.
5. Admin CMS, version history and media management.
6. Search, sitemap, analytics, monitoring, backups and security review.
7. Optional RAG/AI search only after curated, licensed, source-grounded content exists.

## 12. Definition of done
Tests pass; migrations/index setup is documented; errors are observable; no secrets in repo; authorization tested at API layer; source attribution is visible; keyboard navigation works; mobile layout works; backup restore is tested; editorial review and disclaimers are in place.
