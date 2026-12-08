# Law Authority — Implementation Roadmap

| | |
|---|---|
| Date | 08 December 2026 |
| Based on | `docs/REPOSITORY_AUDIT.md` (issue IDs such as `A-1` and `ACT-1` refer to it) and `docs/LawAuthority_Project_Blueprint.pdf` §12 |
| Rule | **Fix what exists and is broken before adding anything new.** Each stage ends with its acceptance checks passing. |
| Status | **Proposal. Nothing here is approved or implemented.** |

Effort is relative: **S** is under half a day, **M** is 1–2 days, **L** is 3 or more days. These are planning estimates only.

---

## Overview

| Stage | Goal | Blueprint mapping | Changes behaviour of existing features? |
|---|---|---|---|
| **0. Decisions** | Settle the open product questions that block correct fixes | §12 "Open decisions" | No |
| **1. Stabilise** | Production build passes. Security hotfixes. Broken admin flows fixed. | Phase 0 follow-up | Bug fixes only |
| **2. Consistency and quality gate** | One API format, no duplicate routes, ESLint, regression tests | §10 API conventions | Internal. API format changes, frontend updated with it. |
| **3. Complete existing modules** | Sources, Categories, Sections, Acts public pages, SEO basics | P0 source links, P2 knowledge library | Adds missing pieces to existing modules |
| **4. Governance foundation** | RBAC, versioning and audit, workflow and review, refresh sessions | Phases 1–3 | Yes: publishing goes through review |
| **5. New editorial features** | News MVP, Research inbox, Publishing and scheduling | Phases 4–6 | New modules |
| **6. AI assistance** | Provider adapter, research, drafting and quality agents | Phases 7–8 | New modules |
| **7. Knowledge expansion and hardening** | Case summaries, notifications, search, CI and deployment, monitoring | Phases 9–10 | New modules and operations |

Stages 1 and 2 are entirely about **existing** code. Nothing new is built until Stage 1 passes.

---

## Stage 0 — Decisions needed from you before or while Stage 1 runs

| # | Decision | Why it matters | Recommended default |
|---|---|---|---|
| D1 | **Test data**: unpublish or delete the "fictional test entry" judgment and the "sample" article? | Both are publicly visible today (J-6) | Unpublish now (set to `draft`), delete later |
| D2 | **Rich-text scope**: should articles support images, tables, colours and alignment? | Decides whether we shrink the editor or widen the sanitiser (ART-1) | Allow tables, H1–H4, superscript, subscript, `mark`, https images with alt text and `text-align`. Drop arbitrary colours. |
| D3 | **Public self-registration**: keep `POST /auth/register` and the public `/login` page? | No reader features exist (S-6, W-10) | Disable both until reader accounts are a product requirement |
| D4 | **Role model**: which roles exist now? | Current roles (reader, author, reviewer, editor, admin) do not match the blueprint's two-person model (S-2) | `admin` (Technical Manager) and `reviewer` (Advocate) now. Keep `author` and `editor` defined for future contributors. |
| D5 | **Canonical URL on articles**: support it or remove the field? | The field currently breaks saving (ART-3) | Remove it from the form now. Canonicals are generated from the slug. |
| D6 | **Legal term translations**: separate linked records or embedded translations? | Schema shape (D-5) | Defer. Keep one language per record for now (blueprint default "start English"). |
| D7 | **Full judgment text storage** policy | Copyright and storage (J-4) | Store summary plus official link. Keep `judgmentText` optional and internal until counsel confirms. |

---

## Stage 1 — Stabilise existing functionality

### 1.1 Restore the production build (S) — **release blocker**

| Task | Issue | Change |
|---|---|---|
| Move `deleteActAction` out of the page file into `acts/actions.ts` | ACT-2 / W-2 | `admin/(protected)/acts/page.tsx`, `acts/actions.ts` |
| Add `slug` (and `language`) to `JudgmentSummary` and `LegalTerm` types | W-1 | `types/content.ts` |

**Acceptance:** `tsc --noEmit` (web) exits 0, and `npm run build` (root) exits 0.

### 1.2 Security hotfixes (S–M)

| Task | Issue | Change |
|---|---|---|
| Escape `search` and `court` regex input in judgments, and cap length in `judgmentListQuerySchema` | A-1 | `admin-judgments.controller.ts`, `judgment.schemas.ts` |
| Remove the temporary debug log | A-5 | `admin-articles.controller.ts` |
| Configure `trust proxy`, and exempt or raise the limit for requests from the Next.js server, so public traffic is not throttled collectively | SEC-1 | `app.ts`, `env.ts` |
| Disable or guard `/auth/register` (per D3) | S-6 | `auth.routes.ts` |
| Apply D1 to test data (one-off, run manually and reviewed) | J-6 | data only |

**Acceptance:**
- `GET /content/judgments?search=(` returns 200 with an empty result, not 500. A regression test covers this.
- No content data appears in API logs.

### 1.3 Fix broken admin flows (M)

| Task | Issue | Change |
|---|---|---|
| Create `admin/(protected)/acts/[id]/edit/page.tsx`, reusing `ActForm` and `updateActAction` | ACT-1 | new page (reuses existing form and action) |
| Check `result.ok` in Act delete | ACT-3 | `acts/actions.ts` |
| Stop the article edit form from resetting status (do not send `status` unless the user changes it) | ART-2 | `articles/[id]/page.tsx` |
| Resolve the canonical URL field (per D5) | ART-3 | `articles/[id]/page.tsx` (and the schema/model if kept) |
| Align the editor toolbar and the sanitiser allowlist (per D2), with a round-trip test | ART-1 | `ArticleRichTextEditor.tsx`, `sanitizeArticleHtml.ts`, the DOMPurify config in `articles/[slug]/page.tsx` |
| Fix status-update error swallowing | ART-6 | `articles/page.tsx` |
| Fix admin Judgments pagination (pass through `pagination`, or switch the API to `meta`, which is done properly in 2.1) | J-2 | `lib/admin-api.ts` or the controller |
| Validate the final source list on publish | A-6 | `admin-articles.controller.ts` |
| Null-safe author check | A-7 | `admin-articles.controller.ts` |
| Correct the `sources` populate fields | A-8 | `content.controller.ts` |
| Allow clearing optional Act and Judgment fields | A-9, A-10 | Act/Judgment controllers and actions |
| Fix the `revalidatePath("/terms")` target | LT-4 | `terms/actions.ts` |

**Acceptance (manual, logged in as admin, plus API tests where feasible):**
- An Act can be edited and saved.
- Deleting with an insufficient role shows the error.
- Editing a published article keeps it published.
- An article containing a table or H1 (if allowed by D2) survives save and reload unchanged.
- An admin Judgments list with more than 10 items paginates.

### 1.4 Configuration and visual defects (S)

| Task | Issue |
|---|---|
| Use one server-side `API_URL` for the web app. Update `.env.example` and `DEPLOYMENT.md`. Set `NEXT_PUBLIC_SITE_URL`. | W-3, §11.4 |
| Add the `legal.gold` colour (or replace the classes). Fix `min-h-18`. | W-4, W-5 |
| Remove the duplicated "\| LawAuthority" from page titles | §10 |
| Remove nested `<main>` elements | W-7 |
| Delete the `-Uri` file. Ignore and untrack `*.tsbuildinfo`. Add a `create-admin` npm script with hidden password input. | R-3, R-4, R-5, S-8 |
| Run `npm install` / `npm ci` as a documented first step | R-1 |

**Acceptance:**
- Page titles render once, for example `Judgments and Case Law | LawAuthority`.
- One `<main>` per page.
- The Articles hero shows its gold accents.
- With only `API_URL` set, both public and admin pages load.

### 1.5 Dependency security updates (S–M, separate PR)

- Patch-level upgrade of `next` (critical advisory) and `mongoose` (high). Re-run all checks.
- Defer the `vitest` major upgrade and the API `zod` v3 → v4 migration to Stage 2, because both are breaking.

**Acceptance:** `npm audit` shows no critical vulnerabilities in runtime dependencies, and all checks pass.

**Stage 1 exit criteria:**
- Root build, API typecheck, web typecheck and API tests all pass.
- The issues listed above are closed.
- Manual smoke test of all four admin modules while logged in.

---

## Stage 2 — Consistency and quality gate

| Task | Issue | Effort |
|---|---|---|
| Standardise every endpoint on `{ data, meta }` / `{ error: { code, message, details } }`. Controllers throw `HttpError`; no hand-written error JSON. | A-2 | M |
| Remove duplicate public routes (keep one per resource) and update frontend calls | A-3, LT-2 | S |
| Move public judgment handlers into their own controller (and optionally a `modules/judgments/` folder) | A-4 | S |
| Delete frontend shape-guessing helpers | W-6 | S |
| Extract shared helpers (`escapeRegex`, `slugify`, `parsePagination`, `isDuplicateKeyError`, a `runAdminAction` wrapper for server actions) | §13.1, W-15 | S |
| Show validation `details` in admin forms | ART-7 | S |
| Add ESLint (`eslint-config-next` for web, `typescript-eslint` for API). Split `lint` and `typecheck` scripts. | R-2 | S |
| Upgrade `vitest` (major). Migrate API `zod` to v4 to match web. | SEC-2, SEC-4 | M |
| **Regression tests**: auth (login, admin role refusal, expired token), RBAC per route, CRUD per module, regex escaping, sanitiser round-trip, publish-requires-source. Use an in-memory MongoDB or a dedicated test database. | §12 | M–L |
| Delete unused code: `components/admin/SectionTitle.tsx`, unused `apiPost` | W-12, W-13 | S |

**Exit criteria:**
- Every API response matches the envelope (covered by tests).
- `lint`, `typecheck`, `test` and `build` all pass in one command.
- Test coverage exists for every Stage 1 fix.

---

## Stage 3 — Complete existing modules

These modules already have models or partial implementations. Completing them comes before any new blueprint module.

| Task | Issue | Notes | Effort |
|---|---|---|---|
| **Sources module**: admin CRUD API and UI, plus a source picker in the article editor. Add reliability and permitted-use fields (blueprint §08). | ART-4, D-2 | Unblocks article publishing from the CMS. Blueprint P0 "source links". | M |
| **Categories admin**: CRUD and a category select in the article form | ART-5 | — | S |
| **Acts public detail** `/acts/[slug]`, with list cards linking to it | ACT-4 | The API already exists | S |
| **Sections module**: add a `slug` field, admin CRUD under an Act, and a public `/acts/[actSlug]/sections/[sectionSlug]` page | ACT-5, D-4 | Must never invent statutory text: entered from official sources only | M–L |
| Public pagination on articles, judgments and dictionary | ART-8 | — | S |
| SEO: dynamic sitemap with real `updatedAt` dates, canonicals on all lists, Article JSON-LD on article detail | §10 | — | M |
| Public chrome in a `(public)` route group (admin no longer shows the public header and footer). Mobile navigation. Remove the dead `/login` page (per D3). | W-8, W-9, W-10 | — | S–M |
| `middleware.ts` early redirect for `/admin/*` | S-7 | — | S |

**Exit criteria:**
- An article can be created, given a source and category, and published entirely from the CMS.
- Acts and Sections are browsable publicly.
- The sitemap lists published content with genuine dates.

---

## Stage 4 — Governance foundation (blueprint Phases 1–3)

This stage changes how publishing works. It needs your sign-off on the role model (D4) and on the workflow states.

### 4.1 RBAC — blueprint Phase 1 (M)
- Permission catalogue as in blueprint §06 (`content:create`, `content:approve`, `content:publish` and so on), with a role-to-permission map in one place.
- `requirePermission()` middleware. Re-check user status and role against the database (S-3).
- Fix the reviewer and author mismatch (S-1b, S-2).
- **Acceptance:** the backend rejects every unauthorized action, verified by a permission test matrix.

### 4.2 Versioning and audit — blueprint Phase 2 (M–L)
- New collections: `ContentVersion` (snapshot and content hash), `ReviewRecord`, append-only `AuditLog`.
- Replace hard deletes with archive (A-12, D-9).
- **Acceptance:** every edit creates a version, every state change creates an audit entry, and restoring a version is tested.

### 4.3 Workflow and review queue — blueprint Phase 3 (L)
- A central state-transition service with blueprint §05 statuses, applied to **all four existing content types**. Migrate existing status values (D-1).
- Remove `status` from general update payloads (S-1). Add dedicated endpoints: submit, approve, reject, request revision, publish, unpublish.
- Publishing guard (blueprint §10): approved status, approval bound to the current version hash, publish permission, sources present.
- Admin review queue UI for the Advocate. Real dashboard counts (W-11).
- **Acceptance:** invalid transitions are blocked, editing approved content invalidates the approval, and a rejected item cannot be published by an admin.

### 4.4 Sessions (M)
- Refresh-token rotation with server-side session records. Logout revokes the session.
- **Acceptance:** an admin can work for more than 15 minutes without losing form data.

---

## Stage 5 — New editorial features (blueprint Phases 4–6)

| Phase | Work | Acceptance (from blueprint) |
|---|---|---|
| 4. News MVP | News model (blueprint §08 fields), CRUD APIs, editor reuse, public `/news` list and detail, news categories | Manual news is reviewed and safely published through the Stage 4 workflow |
| 5. Research inbox | ResearchItem model, duplicate checks, triage UI, conversion to content | Manual research is triaged and converted |
| 6. Publishing | Scheduling service, Redis and BullMQ worker, idempotent publish and unpublish, alerts | Only the current approved version publishes, and retries never double-publish |

---

## Stage 6 — AI assistance (blueprint Phases 7–8)

- Provider adapter, `AIAgentConfig` and `AIRun` records, budget and rate limits, versioned prompts.
- Research agent (creates research candidates only), then drafting and quality agents with server-side schema validation and risk flags.
- **Hard rule (CLAUDE.md §4):** agents can never approve, schedule or publish. This is enforced by the Stage 4 permission system, not by prompts.

## Stage 7 — Knowledge expansion and hardening (blueprint Phases 9–10)

- CaseSummary (linked to Judgment), Notifications (government notices), cross-links between content types (D-3), legal term translations (D6).
- Search across content types (Mongo `$text` first, Atlas Search later) (A-11).
- CI pipeline, deployment configuration, backups and restore drills, monitoring, request IDs and structured logging, web security headers (SEC-3).
- Documentation the blueprint calls for: `CONTENT_WORKFLOW.md`, `DATABASE_SCHEMA.md`, `SECURITY.md`, `AI_GOVERNANCE.md`.

---

## Suggested first approved work package

**Stage 1.1 + 1.2 + 1.3** (build blockers, security hotfixes, broken admin flows), delivered as small, separately reviewable commits on `development`. Every change touches existing files only, except the new Act edit page, which reuses the existing `ActForm` and `updateActAction`.

Before starting 1.3 I need answers to **D1, D2, D3 and D5**.
