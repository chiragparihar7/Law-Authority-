# Law Authority — Repository Audit (Phase 0)

| | |
|---|---|
| Audit date | 08 December 2026 |
| Branch / commit | `development` @ `42f32db` ("Initial commit") |
| Scope | Entire monorepo: `apps/api`, `apps/web`, root config, `docs/` |
| Compared against | `docs/LawAuthority_Project_Blueprint.pdf` v1.0 and `CLAUDE.md` |
| Source changes made | None. This report and `IMPLEMENTATION_ROADMAP.md` are the only files added. |

---

## 0. How this audit was done and what it can and cannot claim

**Done:**
- Read every source file in `apps/api/src` and `apps/web/src`, plus all config, env examples and existing docs.
- Ran every check script that exists in `package.json`: API typecheck, web typecheck, API tests, API build and web build.
- Ran the app locally (`npm run dev`) against the local MongoDB. Sent unauthenticated HTTP requests to the public API, the admin API and every public page.

**Not done (marked _Unknown / not exercised_ below):**
- **No admin login was performed.** No test user exists, and creating one would write to the database. Admin create, edit, delete and status flows are therefore **verified by reading the code only**, not by clicking through them. Wherever a status depends on that, the table says "code-verified".
- No load testing, no browser or accessibility testing, no production or deployment environment inspection (none is configured in the repository).

**Status labels used:**
- **Working**: behaves correctly for its intended scope (verified by run or code).
- **Partially Working**: works in part; defects or missing pieces affect real use.
- **Broken**: fails at its main purpose.
- **Not Implemented**: no code exists.

---

## 1. Executive summary

The repository is a functioning foundation for four content types: Articles, Judgments, Acts and Legal Terms. Each has a Mongoose model, public read APIs, protected admin CRUD APIs, admin pages and (except Acts) public detail pages. Authentication works through an HttpOnly cookie on the web side and a short-lived JWT on the API side.

There are, however, **two release blockers** and **one governance defect** that should be fixed before anything new is built:

1. **The web production build fails** (`next build` exits 1). The causes are an illegal named export in an admin page plus 4 TypeScript errors in public pages. The site cannot currently be deployed.
2. **The public judgments API crashes with HTTP 500 on ordinary input.** Search text is passed straight into a MongoDB regex. Verified: `GET /api/v1/content/judgments?search=(` returns 500. This is both a bug and a denial-of-service risk.
3. **The legal-review workflow required by `CLAUDE.md` and the blueprint is not enforced.** Editors and admins can publish articles without a reviewer. The `reviewer` role is blocked from approving articles. Judgments, Acts and Legal Terms can be published directly by `author`, `editor` or `admin` from a status dropdown, with no review step at all.

Other confirmed defects include:
- The Acts edit page returns 404 (the page was never created).
- Editing a published article silently unpublishes it.
- Article edits that include a canonical URL are rejected by the API.
- The rich-text editor offers features (images, tables, colours, alignment and more) that the backend sanitiser deletes on save.
- Admin Judgments pagination never shows more than one page.
- Deleting an Act reports success even when the API refuses.

Of the blueprint's proposed modules, **none of the governance or editorial modules exist yet**: News, Research Inbox, Review Queue, ContentVersion, ReviewRecord, AuditLog, publishing and scheduling, AI agents, Users and Roles admin, Notifications, Case Summaries and Search. Sections, Sources and Categories have models but no management API or UI.

---

## 2. Verification results (actually executed)

| Check | Command | Result |
|---|---|---|
| Dependencies | `npm install` | Succeeded. **`concurrently` was missing before this.** `npm audit`: 14 vulnerabilities (3 critical, 6 high, 5 moderate). See §11.9. |
| API typecheck | `npm run lint -w @lawauthority/api` (`tsc --noEmit`) | **Pass** (exit 0) |
| API tests | `npm test -w @lawauthority/api` (`vitest run`) | **Pass**: 1 file, 1 test (`GET /api/v1/health`) |
| API build | `npm run build -w @lawauthority/api` | **Pass** |
| Web typecheck | `tsc --noEmit` in `apps/web` | **Fail**: 4 errors (see W-1) |
| Web build | `npm run build -w @lawauthority/web` | **Fail**: invalid page export (see W-2), and the type errors above |
| ESLint | — | **Not configured.** Both `lint` scripts run `tsc --noEmit` only. No ESLint config or dependency exists. |
| Dev servers | `npm run dev` | Both start. API logs `MongoDB connected` and `API listening on :5000`. Web serves on :3000. |

**Live HTTP results (unauthenticated):**

| Request | Result |
|---|---|
| `GET /` `/articles` `/articles/[slug]` `/judgments` `/judgments/[slug]` `/legal-dictionary` `/legal-dictionary/[slug]` `/acts` | 200 |
| `GET /admin/*` without a cookie | Server-side redirect to `/admin/login`. No admin content is sent. Delivered as a 200 response containing an in-page redirect, because the redirect happens in the layout rather than in middleware. |
| `GET /admin/acts/<id>/edit` | **404** |
| `GET /news`, `/search` | 404 (not implemented) |
| `GET /api/v1/admin/articles` and `/admin/judgments` and `/auth/me` without a token | 401 (correct) |
| `GET /api/v1/content/judgments?search=(` | **500 INTERNAL_ERROR** |
| `GET /api/v1/content/judgments?court=[` | **500 INTERNAL_ERROR** |

**Current database contents** (from public endpoints):
- 1 published article (described in its own excerpt as a "sample article")
- 1 published judgment whose court field reads **"Gujarat High Court (fictional test entry)"**
- 1 published legal term ("Bail")
- 0 published Acts
- 0 categories

The fictional judgment is publicly visible today.

---

## 3. Module status overview

| # | Module | Status | Key reason |
|---|---|---|---|
| 1 | Root monorepo config and scripts | Partially Working | Dev works. Web build fails. No ESLint. Stray `-Uri` file and tracked `tsconfig.tsbuildinfo`. Admin scripts have no npm entry. |
| 2 | API core (app, env, error handler, middleware) | Partially Working | Sound structure. Response shapes differ between modules. Duplicate public routes. |
| 3 | Auth: API (login, admin login, me, logout, register) | Partially Working | Login and `me` work. Logout does nothing server-side. No refresh. Public `register` is open. |
| 4 | Auth: admin web session | Partially Working | HttpOnly cookie works. Session hard-expires after 15 minutes with no refresh, which can lose in-progress edits. |
| 5 | Authorization / RBAC | Partially Working | Role checks exist on every admin route. Roles do not match the workflow (see §6). Role is taken from the JWT, not re-checked against the database (except in Articles). |
| 6 | Articles: API | Partially Working | CRUD works. Workflow is not enforced. Temporary debug log left in. Sources can be emptied on publish. |
| 7 | Articles: admin UI | Partially Working (code-verified) | Create, list and status work. Edit unpublishes published articles. Canonical URL breaks saving. No source or category picker. |
| 8 | Articles: public | Working | List and detail pages, metadata, sanitised body, sources list. No pagination (first 12 only). No structured data. |
| 9 | Judgments: API | Partially Working | CRUD works. Regex input crashes it (500). Different response shape. Anyone with a write role can publish directly. |
| 10 | Judgments: admin UI | Partially Working (code-verified) | CRUD works. Pagination broken. Dates cannot be cleared. |
| 11 | Judgments: public | Partially Working | Pages render in dev. Type errors break the production build. Duplicated page title. |
| 12 | Acts: API | Working | Public list and detail, admin CRUD with Zod validation. Different response shape. |
| 13 | Acts: admin UI | **Broken** (edit) / Partially Working (rest) | Edit route 404. Delete reports false success. Page file breaks the production build. |
| 14 | Acts: public | Partially Working | List only. No `/acts/[slug]` page although the API supports it. Cards are not links. |
| 15 | Sections | **Not Implemented** | Model only. No API, no UI. |
| 16 | Sources | **Not Implemented** | Model only. No API, no UI. One one-off script links a source to an article. |
| 17 | Categories | Partially Working | Model and public list endpoint. No admin CRUD. Article form asks for a raw MongoDB ID. 0 categories exist. |
| 18 | Legal dictionary: API | Working | Public and admin CRUD, Zod validation, slug handling. |
| 19 | Legal dictionary: admin UI | Working (code-verified) | Create, edit and delete with en/hi/gu language select. |
| 20 | Legal dictionary: public | Partially Working | Renders in dev. Type errors break the production build. Duplicated page title. |
| 21 | Public home, header and footer | Partially Working | Static content works. No mobile navigation. Header "Sign in" goes to a dead page. Undefined Tailwind colour. |
| 22 | Public `/login` page | **Broken** | Form has no handler. Button reads "Sign-in integration pending". |
| 23 | Admin dashboard (`/admin`) | Partially Working | Static cards labelled "Scaffold". No real data. |
| 24 | SEO: metadata, sitemap, robots, structured data | Partially Working | Per-page metadata and canonicals. Duplicated "\| LawAuthority" suffix. Static sitemap. No JSON-LD. |
| 25 | Error handling | Partially Working | Central handler exists. Many controllers bypass it with their own response formats. |
| 26 | Security baseline | Partially Working | Helmet, CORS, rate limits, bcrypt, Zod, HTML sanitising. See §11 for weaknesses. |
| 27 | Tests | Partially Working | 1 smoke test passes. No tests for auth, RBAC, CRUD or sanitising. |
| 28 | Deployment config | **Not Implemented** | No Dockerfile, CI, hosting config or process manager. A 9-line checklist only. |
| 29 | Blueprint governance modules | **Not Implemented** | See §13. |

---

## 4. Root monorepo configuration

**Files:** `package.json`, `tsconfig.base.json`, `.gitignore`, `README.md`

- npm workspaces (`apps/*`). Scripts: `dev`, `dev:web`, `dev:api`, `build`, `lint`, `test`. The root `build` runs API then web, so **it currently fails** because the web build fails.
- `test` covers the API only. The web app has no test runner.

| ID | Issue | Files | Root cause | Recommendation | Affects |
|---|---|---|---|---|---|
| R-1 | `concurrently` was not installed at audit start, so `npm run dev` failed until `npm install` | `package.json`, `node_modules` | Lockfile and node_modules were out of sync | Document `npm install` (or `npm ci`) as a mandatory first step | Onboarding |
| R-2 | No ESLint, although `CLAUDE.md` §6 requires ESLint checks | both `package.json` | Never added | Add `eslint` and `eslint-config-next` (web) and `typescript-eslint` (API). Keep `tsc --noEmit` as a separate `typecheck` script. | CI and quality gate |
| R-3 | Stray empty file `-Uri` is committed in the repo root | `/-Uri` | Probably a mistyped PowerShell command (`Invoke-WebRequest -Uri`) | Delete it | — |
| R-4 | `apps/web/tsconfig.tsbuildinfo` is committed | `.gitignore` | `*.tsbuildinfo` is not ignored | Add `*.tsbuildinfo` to `.gitignore` and untrack the file | Noisy diffs |
| R-5 | Admin bootstrap script `createAdmin.ts` and the two data scripts have no npm script. The only way to run them is undocumented (`npx tsx src/scripts/...`). | `apps/api/src/scripts/*`, `apps/api/package.json` | Never wired | Add `"create-admin": "tsx src/scripts/createAdmin.ts"`. Remove or archive the one-off article scripts. | Admin onboarding |
| R-6 | No `packages/shared-*` workspace for shared types and validation | — | Not built yet | Blueprint §09 recommends it. Introduce it once API response shapes are standardised (see A-2). | Type drift (see W-1) |

---

## 5. Backend (`apps/api`)

### 5.1 Structure

```
src/
  app.ts, server.ts
  config/      env.ts (Zod-validated env), database.ts
  middleware/  authenticate.ts (authenticate + authorize), errorHandler.ts, notFound.ts, validate.ts
  models/      Act, Article, Category, Judgment, LegalTerm, Section, Source, User
  modules/
    auth/              routes, controller, service, schemas
    content/           public content routes (articles, categories, acts, judgments, terms) +
                       admin articles + admin and public judgments + sanitizeArticleHtml
    acts/              public + admin routes/controllers, schemas
    legal-dictionary/  public + admin routes/controllers, schemas
  scripts/     createAdmin.ts, add-anticipatory-bail-source.ts, check-article-status.ts
  tests/       health.test.ts
  utils/       asyncHandler.ts, httpError.ts
```

Only the `auth` module has a service layer. All other modules put business logic in controllers. Blueprint §10 asks for thin controllers with logic in services.

### 5.2 Registered routes (`apps/api/src/app.ts`)

| Mount | Endpoints | Auth |
|---|---|---|
| `/api/v1/health` | GET | public |
| `/api/v1/auth` | POST `/register`, POST `/login`, POST `/admin/login`, GET `/me`, POST `/logout` | `me` and `logout` need a token. The other three are limited to 10 requests per 15 minutes. |
| `/api/v1` (content.routes) | GET `/articles`, `/articles/:slug`, `/categories`, `/acts`, `/judgments`, `/legal-terms` | public |
| `/api/v1/content/judgments` | GET `/`, `/:slug` | public |
| `/api/v1/content/legal-terms` | GET `/`, `/:slug` | public |
| `/api/v1/content/acts` | GET `/`, `/:slug` | public |
| `/api/v1/admin/articles` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE `/:id` | token + roles |
| `/api/v1/admin/judgments` | same | token + roles |
| `/api/v1/admin/legal-terms` | same | token + roles |
| `/api/v1/admin/acts` | same | token + roles |

Role matrix for all four admin route groups:
- **GET**: author, reviewer, editor, admin
- **POST / PATCH**: author, editor, admin
- **DELETE**: editor, admin

### 5.3 Backend issues

| ID | Issue | Files | Root cause | Recommendation | Affects |
|---|---|---|---|---|---|
| A-1 | **Public judgments API returns 500 on special characters (verified).** It is also a ReDoS (regex denial-of-service) vector. | `modules/content/admin-judgments.controller.ts` lines 88–103 (public) and 180–195 (admin) | `search` and `court` are put into `$regex` without escaping. Other modules escape correctly. | Escape input with the shared `escapeRegex` helper and cap search length (for example `.max(100)` in `judgmentListQuerySchema`) | Public judgments, admin judgments |
| A-2 | **Four different response formats** | all controllers | Each module was written separately | Pick one envelope: `{ data, meta }` on success and `{ error: { code, message, details } }` on failure (already documented in `docs/SYSTEM_DESIGN.md` §7). Make every controller throw `HttpError` instead of writing responses itself. Then remove the frontend shape adapters (W-6). | Every frontend consumer |
| A-3 | **Duplicate public endpoints** for the same data with different formats | `content.routes.ts` vs `judgment.routes.ts`, `act.routes.ts`, `legal-term.routes.ts` | New modules were added without retiring the old routes | Keep one public route per resource. Migrate frontend calls, then remove the duplicates. | Public pages |
| A-4 | Public judgment handlers live in `admin-judgments.controller.ts` | `content/judgment.routes.ts` imports from it | Organisation | Move them to `judgment.controller.ts`. Consider a `modules/judgments/` folder to match `acts/` and `legal-dictionary/`. | Maintainability |
| A-5 | Temporary debug log prints database name, filters and article titles on every admin list request | `admin-articles.controller.ts` lines 140–151 | Left in after debugging | Remove | Logs, information exposure |
| A-6 | Article publish can end with **zero sources**. The check passes when the stored article has sources, then the update sets `sources: []`. | `admin-articles.controller.ts` lines 281–289 and 319–321 | The check looks at old and new values separately | Validate against the final source list | Articles governance |
| A-7 | `getAdminArticle` can crash with 500 if the author's user record is deleted | `admin-articles.controller.ts` line 182 (`article.author._id`) | `populate()` returns `null` for a missing user | Null-safe check (`article.author?._id`), or prevent user deletion (use suspension instead) | Admin articles |
| A-8 | `GET /articles/:slug` populates `sources` with the field `sourceUrl`, which does not exist on `Source` | `content.controller.ts` line 73 | Typo or leftover | Select `title url publisher sourceType` | Article detail |
| A-9 | Act update cannot clear optional fields. Empty strings become `undefined`, which Mongoose ignores. | `admin-acts.controller.ts` `normalizePayload` | `undefined` means "no change" | Use `$unset` for cleared fields, or accept `null` | Acts admin |
| A-10 | Judgment update cannot clear `decisionDate`. The frontend drops the field when it is empty. | `admin-judgments.controller.ts` `normalizeJudgmentInput`; web `judgments/actions.ts` | Same as A-9 | Same | Judgments admin |
| A-11 | Text indexes are defined on all content models but never used. Every search uses unanchored case-insensitive regex, which cannot use an index. | `models/*.ts` | — | Use `$text` search, or Atlas Search later (blueprint P4) | Search performance |
| A-12 | Hard deletes everywhere (`findByIdAndDelete`) | all admin controllers | — | Prefer `archived` status or soft delete. Blueprint requires preserved history (§06 escalation rules). | Audit and versioning |
| A-13 | Service layer missing outside auth | all modules | — | Introduce services as modules are touched, especially where workflow rules will live | Blueprint §10 |

---

## 6. Authentication and authorization

**How it works today:**
1. The browser posts credentials to the Next route `/api/admin/login`.
2. That route calls API `POST /auth/admin/login`, which allows only the `admin`, `editor` and `reviewer` roles.
3. The JWT (15-minute TTL) is stored in an **HttpOnly, SameSite=Lax cookie** (`lawauthority_admin_token`, Secure in production).
4. Server components and server actions read the cookie and call the API with `Authorization: Bearer`.
5. `/admin/(protected)/layout.tsx` calls `requireAdmin()`, which calls `/auth/me` and redirects to `/admin/login` on failure.

This is a reasonable baseline. The token never reaches client-side JavaScript.

| ID | Issue | Files | Root cause | Recommendation | Affects |
|---|---|---|---|---|---|
| S-1 | **Workflow is not enforced.** (a) `editor` and `admin` can move an article straight to `published` without any reviewer. `reviewedBy` is then set to the publisher. (b) **`reviewer` cannot approve or reject articles**: PATCH is limited to author, editor and admin. (c) Judgments, Acts and Legal Terms accept any status from author, editor or admin, so content is published directly from a dropdown. | `admin-*.routes.ts`, `admin-articles.controller.ts` lines 236–303, judgment/act/term controllers and schemas | No workflow module. Status is a plain editable field. | Blueprint Phases 1–3: permission catalogue, a central state-transition service, a reviewer-only approve endpoint, and a publish guard. Remove `status` from general update payloads. | All content, legal governance |
| S-2 | The `author` role exists in the API, but authors are **refused at admin login**. All author-specific code (ownership filters, locked edits) cannot be reached. | `auth.service.ts` line 9; web `lib/admin-auth.ts` line 19; `api/admin/login/route.ts` line 59 | Role lists disagree | Decide the role model (blueprint §06: manager/admin, legal reviewer, future writer). Define it once and share it. | RBAC |
| S-3 | Role and status come from the JWT. A suspended or demoted user keeps access until the token expires. Only Articles re-checks the database (`getActiveUser`). | `middleware/authenticate.ts` | Stateless JWT | Load the user in `authenticate` (cached), or keep the TTL short and add a revocation list | All admin APIs |
| S-4 | Logout only deletes the cookie. The API `/auth/logout` is never called and revokes nothing. | `web api/admin/logout/route.ts`; `auth.controller.ts` | Starter | Acceptable with a 15-minute TTL until refresh sessions exist. Then revoke server-side. | Session security |
| S-5 | No refresh. The admin cookie and JWT both expire after 15 minutes. A form submitted after expiry fails with "session expired", and the typed content is lost. | `api/admin/login/route.ts` line 82; `env.JWT_ACCESS_TTL` | Starter | Add refresh-token rotation (HttpOnly cookie, server-side session record) as the README and SYSTEM_DESIGN already plan | Admin usability, rich-text editing |
| S-6 | `POST /auth/register` is publicly open and creates `reader` accounts. Readers have no use in the product today. No email verification. | `auth.routes.ts` lines 19–24 | Starter | Disable it until reader accounts are a product decision | Attack surface |
| S-7 | Route protection is done in the layout, so unauthenticated `/admin/*` requests return 200 with an in-page redirect instead of a 307. Server actions on protected pages still run without that layout check (the API protects them). | `admin/(protected)/layout.tsx` | No `middleware.ts` | Add `middleware.ts` that checks the cookie exists and redirects early. Keep `requireAdmin()` as the real check. | UX, defence in depth |
| S-8 | `createAdmin.ts` echoes the password while it is typed | `scripts/createAdmin.ts` line 18 | Uses readline | Use hidden input | Ops hygiene |

**Admin login redirect loop (reported in blueprint §03):** not reproduced in code. The flow is login, then `router.replace("/admin")`, then the layout checks `/auth/me`. A loop would happen if the cookie was not set, or if `/auth/me` failed while `/admin/login` redirected back to `/admin`. `/admin/login` is outside the `(protected)` group and has no redirect logic, so **no loop path exists in the current code**. _Not exercised with a real login._

---

## 7. MongoDB models and relationships

| Model | Key fields | References | Status values | Notes |
|---|---|---|---|---|
| User | name, email (unique), passwordHash (hidden), role, status | — | active / suspended | Roles: reader, author, reviewer, editor, admin |
| Article | title, slug (unique), excerpt, body (HTML), tags, seoTitle, seoDescription, publishedAt, reviewedAt | `author` (User, required), `reviewedBy` (User), `category` (Category), `sources[]` (Source) | draft, in_review, approved, published, archived | Only model linked to `Source` |
| Judgment | title, slug, court, caseNumber, citation, neutralCitation, decisionDate, bench[], summary, judgmentText, sourceUrl (required) | `reviewedBy` (never set by any code) | draft, published, archived | Source is a plain URL, not a `Source` reference |
| Act | title, shortTitle, slug, actNumber, year, jurisdiction, state, officialSourceUrl, enactmentDate, effectiveFrom, sourceAccessedAt, notes | — | draft, published, archived | — |
| Section | sectionNumber, heading, text, notes, sourceUrl, effectiveFrom, effectiveTo | `act` (Act, required); unique (act, sectionNumber) | draft, published, archived | **Unused by any API** |
| LegalTerm | term, slug (unique), definition, language (single string, default `en`), sourceUrl | — | draft, published, archived | One language per record |
| Category | name, slug, description, type (article / act / judgment / term) | — | — | Read-only list API. 0 records. |
| Source | title, publisher, url, sourceType, accessedAt, reliabilityNotes | — | — | **Unused by any API** |

**Database design problems:**

| ID | Issue | Recommendation |
|---|---|---|
| D-1 | Status sets differ: Article has 5 states, everything else has 3. The blueprint workflow has 12 (draft → pending_review → in_review → needs_revision → resubmitted → approved / rejected → scheduled → published → updated / withdrawn / archived). | Build one shared workflow state machine (blueprint Phase 3) and migrate existing records' status values |
| D-2 | `Source` is only linked from Article. Judgment, Act, Section and LegalTerm store bare URL strings. | Add `sources[]` references, keeping the official-URL fields as-is, and add reliability and permitted-use fields to `Source` (blueprint §08) |
| D-3 | No cross-links (Judgment ↔ Act/Section, Article ↔ Judgment/Act, LegalTerm ↔ Section). Blueprint goal: "Judgments, Acts, sections, terms and explainers are connected." | Add reference arrays in Phase 9 |
| D-4 | `Section` has no `slug`, but blueprint route `/acts/[actSlug]/sections/[sectionSlug]` needs one | Add `slug`, unique per Act |
| D-5 | LegalTerm: one `language` per record and a globally unique `slug`. Hindi and Gujarati versions of the same term cannot share a slug and are not linked to each other. The blueprint mentions en/hi/gu "language fields". | Decide whether translations are separate linked records (`translationOf`) or embedded `translations: { hi, gu }`. The blueprint default is "start English; keep schema ready". |
| D-6 | No versioning or audit collections (ContentVersion, ReviewRecord, AuditLog) | Blueprint Phase 2 |
| D-7 | `Article.reviewedBy` and `reviewedAt` record whoever approved or published, including editors, so they do not represent legal review | Replace with ReviewRecord bound to a content version or hash (blueprint §06) |
| D-8 | `Judgment.reviewedBy` exists but is never written | Remove, or populate it through the workflow |
| D-9 | Hard deletes break referential integrity. For example, deleting a Source leaves dangling IDs in `Article.sources`. | Soft delete or archive, plus reference checks |

---

## 8. Content modules in detail

### 8.1 Articles

| Layer | Path | Status |
|---|---|---|
| Model | `apps/api/src/models/Article.ts` | Working |
| Public API | `GET /api/v1/articles`, `/articles/:slug` (`content.controller.ts`) | Working (verified 200) |
| Admin API | `/api/v1/admin/articles` (`admin-articles.controller.ts`) | Partially Working (S-1, A-5, A-6, A-7) |
| Sanitiser | `content/sanitizeArticleHtml.ts` (server), DOMPurify in `articles/[slug]/page.tsx` (render) | Working, but see ART-1 |
| Admin UI | `admin/(protected)/articles/{page, new, [id]}` + `components/admin/ArticleRichTextEditor.tsx` (TipTap) | Partially Working |
| Public UI | `app/articles/page.tsx`, `app/articles/[slug]/page.tsx` | Working |

| ID | Issue | Files | Root cause | Recommendation |
|---|---|---|---|---|
| ART-1 | **Editor and sanitiser mismatch, so content is silently lost.** The TipTap editor offers H1/H5/H6, images, tables, text alignment, text colour, highlight, superscript and subscript. The backend sanitiser allows only `p h2 h3 h4 strong b em i u s ul ol li blockquote a br hr pre code` with no `style`, `class` or `src`. Everything else is deleted when the article is saved, without telling the editor. | `ArticleRichTextEditor.tsx` lines 68–120; `sanitizeArticleHtml.ts` | The two were written separately | Make them agree. Either cut the toolbar down to what the sanitiser allows, or extend the allowlist (`h1`–`h6`, `table`/`thead`/`tbody`/`tr`/`th`/`td`, `sup`, `sub`, `mark`, `img[src alt]` limited to https, and a narrow `style` allowlist such as `text-align`). Add a test that round-trips editor output. |
| ART-2 | **Editing a published article unpublishes it.** The edit form's status select offers only Draft or Submit for review, and defaults to Draft for any other status. Sending `draft` clears `publishedAt`. | `articles/[id]/page.tsx` lines 405–416 and 43; `admin-articles.controller.ts` lines 293–295 | Edit form also controls status | Do not send `status` from the edit form, or only send it when the user changes it explicitly. Long term: published edits create a new version for re-review (blueprint "updated" state). |
| ART-3 | **Saving fails if Canonical URL is filled.** The form sends `canonicalUrl`, the API's `updateArticleSchema` is `.strict()`, and the model has no such field, so the API returns 400 "Request validation failed". | `articles/[id]/page.tsx` lines 42, 98, 374–383; `article.schemas.ts` line 49 | UI field with no backend support | Either add `canonicalUrl` to the model and schema, or remove the field from the form |
| ART-4 | No way to attach sources in the UI. Publishing requires at least one source, so articles cannot be published from the CMS without running a script (`add-anticipatory-bail-source.ts` exists for exactly this reason). | admin article pages; no Sources API | Sources module missing | Build the Sources module (API and picker). See roadmap. |
| ART-5 | Category is a free-text "MongoDB category ID" input, and no categories exist | `articles/new/page.tsx` lines 290–305 | No Categories admin | Category CRUD and a select box |
| ART-6 | The list-page status update hides the real API error. The `redirect()` call inside `try` throws and is caught, so a generic "status update failed" message replaces it. | `articles/page.tsx` lines 130–158 | Next.js `redirect` throws, and the `catch` swallows it | Move the error redirect out of `try`, or re-throw redirect errors (the pattern already used in `acts/actions.ts`) |
| ART-7 | Validation details are not shown. The API returns field issues in `details`, but the UI shows only "Request validation failed". Frontend minimums (title ≥ 5, excerpt ≥ 20) are not pre-checked. | admin article pages; `lib/admin-api.ts` | — | Show `details`, and use the same schema on both sides |
| ART-8 | Public list shows only the first 12 articles, with no pagination | `app/articles/page.tsx` line 103 | — | Add `?page=` pagination |

### 8.2 Judgments

| ID | Issue | Files | Recommendation |
|---|---|---|---|
| J-1 | Regex crash (A-1) | see A-1 | see A-1 |
| J-2 | **Admin list pagination broken.** The API returns `pagination`, but `adminApi()` only passes through `meta`, so the page always believes there is one page. Records past the first 10 are unreachable from the UI. | `admin-judgments.controller.ts` lines 207–216; `lib/admin-api.ts` line 62; `admin/(protected)/judgments/page.tsx` line 99 | Standardise on `meta` (A-2) |
| J-3 | Direct publish from the create and edit forms by author, editor or admin. No review. | `judgments/new/page.tsx` line 134; `[id]/page.tsx` line 199 | Workflow (S-1) |
| J-4 | `judgmentText` is free text with no length limit, rendered as plain text. Copyright and storage considerations apply to full judgment text (blueprint §10). | `Judgment.ts`, `judgment.schemas.ts` | Set a policy: link to the official text, store excerpts and summaries |
| J-5 | Separate "Case Summary" structure (facts, issues, decision, ratio) does not exist. `summary` is a 3000-character field. | — | Blueprint CaseSummary model (Phase 9) |
| J-6 | Published test data: "Gujarat High Court (fictional test entry)" is live on `/judgments` | database | Unpublish or delete before any public deployment |

### 8.3 Acts and Sections

| ID | Issue | Files | Root cause | Recommendation |
|---|---|---|---|---|
| ACT-1 | **Edit page 404 (blueprint-reported issue, root cause confirmed).** The list and detail pages link to `/admin/acts/[id]/edit`, but no `acts/[id]/edit/page.tsx` exists. `updateActAction` is fully written in `acts/actions.ts` but never used. | `admin/(protected)/acts/page.tsx` line 636; `acts/[id]/page.tsx` lines 187 and 338; `acts/actions.ts` line 114 | Page never created | Create `acts/[id]/edit/page.tsx` that loads the act, renders `ActForm` with `initialValues` and `action={updateActAction}` (the form already posts a hidden `id`) |
| ACT-2 | **Breaks the production build.** `acts/page.tsx` exports `deleteActAction`, and Next.js page files may only export specific names. | `admin/(protected)/acts/page.tsx` line 254 | Server action defined in the page file | Move `deleteActAction` into `acts/actions.ts` |
| ACT-3 | Delete reports success on failure. `adminApi()` never throws, its `ok` flag is ignored, and the action always redirects with `success=deleted`. Example: a reviewer gets 403 but sees "deleted". | `acts/page.tsx` lines 262–274 | — | Check `result.ok` |
| ACT-4 | No public Act detail page or Section pages. The cards are not links, although `GET /content/acts/:slug` exists. | `app/acts/page.tsx` | — | Add `/acts/[slug]` and later `/acts/[actSlug]/sections/[sectionSlug]` |
| ACT-5 | Sections: no API, no admin, no public UI | `models/Section.ts` only | — | Sections module (roadmap) |
| ACT-6 | `admin/acts` list returns `data: { items, ... }` while every other list returns `data: [...]`, which forces the page to carry a 60-line shape-guessing helper | `admin-acts.controller.ts` lines 149–164; `acts/page.tsx` lines 88–166 | A-2 | Standardise |

### 8.4 Legal dictionary

Backend and admin are the most consistent modules: Zod everywhere, escaped regex, `{ data, meta }` responses, and `HttpError`-style error bodies.

| ID | Issue | Files | Recommendation |
|---|---|---|---|
| LT-1 | **Breaks the production build.** The list page uses `t.slug`, but the shared `LegalTerm` type has no `slug`. Same in judgments. | `app/legal-dictionary/page.tsx` lines 62 and 75; `types/content.ts` | Add `slug` (and `language`) to the types (W-1) |
| LT-2 | List calls `/legal-terms` while detail calls `/content/legal-terms` (duplicate routes, A-3) | public pages | Use one route |
| LT-3 | Language model (D-5) | — | Product decision |
| LT-4 | `revalidatePath("/terms")` targets a route that doesn't exist (the public route is `/legal-dictionary`) | `admin/(protected)/terms/actions.ts` | Fix the path |
| LT-5 | Blueprint asks for "examples, languages and related provisions". Only definition and source URL exist. | — | Phase 9 |

---

## 9. Frontend (`apps/web`)

### 9.1 Structure

```
src/app/
  page.tsx, layout.tsx, error.tsx, loading.tsx, not-found.tsx, robots.ts, sitemap.ts
  articles/ [slug]/     judgments/ [slug]/     legal-dictionary/ [slug]/     acts/     login/
  admin/login/          (client page, posts to /api/admin/login)
  admin/(protected)/    layout.tsx (requireAdmin), page.tsx (dashboard),
                        articles/{new,[id]}, judgments/{new,[id]}, acts/{new,[id]}, terms/{new,[id]}
  api/admin/login, api/admin/logout   (Next route handlers)
src/components/  SiteHeader, SiteFooter, SectionTitle, admin/{ActForm, ArticleRichTextEditor, SectionTitle}
src/lib/         api.ts (public apiGet/apiPost), admin-api.ts (server-only, cookie), admin-auth.ts, site.ts
src/types/       content.ts
```

### 9.2 Frontend issues

| ID | Issue | Files | Root cause | Recommendation |
|---|---|---|---|---|
| W-1 | **4 TypeScript errors (build blocker):** `slug` missing on `JudgmentSummary` and `LegalTerm` | `types/content.ts`; `app/judgments/page.tsx` lines 62 and 83; `app/legal-dictionary/page.tsx` lines 62 and 75 | Shared types drifted from API data | Add the missing fields. Long term, shared types package (R-6). |
| W-2 | **Invalid page export (build blocker)** | ACT-2 | — | — |
| W-3 | **Environment variables disagree.** Public pages use `NEXT_PUBLIC_API_URL`, while admin, auth and judgment detail use `API_URL`. `.env.example` lists only `NEXT_PUBLIC_*`, `.env.local` sets only `API_URL`, and `DEPLOYMENT.md` mentions only `NEXT_PUBLIC_API_URL`. Locally both fall back to `localhost:5000`, which hides the problem. In production, whichever one is not set will break that half of the site. | `lib/api.ts`, `lib/admin-api.ts`, `lib/admin-auth.ts`, `api/admin/login/route.ts`, `judgments/[slug]/page.tsx`, `.env.example`, `docs/DEPLOYMENT.md` | Two conventions | Use one server-side `API_URL`. All fetching is server-side, so no `NEXT_PUBLIC_` value is needed for the API. Document it in `.env.example` and fail loudly when it is missing in production. |
| W-4 | **Undefined Tailwind colour `legal-gold`, used 57 times.** Those classes produce no CSS, so the Articles hero styling is missing. | `tailwind.config.ts`; mainly `app/articles/*` | Colour never added to the theme | Add `legal.gold` to the theme, or replace the classes |
| W-5 | `min-h-18` is not a Tailwind 3 class (no effect) | `components/SiteHeader.tsx` line 11 | — | Use `min-h-[4.5rem]` |
| W-6 | Defensive "shape guessing" code to cope with A-2 (`extractAct`, `extractList`, `getLegalTerm`, judgment detail unwrapping) | `admin/acts/*`, `legal-dictionary/[slug]`, `judgments/[slug]` | Inconsistent API | Remove after A-2 |
| W-7 | **Nested `<main>` elements.** The root layout already wraps pages in `<main>`, and several pages add another one (verified on `/judgments`). Invalid HTML and an accessibility problem. | `layout.tsx`; judgments, legal-dictionary, articles and admin login pages | — | Use `<div>` or `<section>` inside pages |
| W-8 | Admin pages render inside the public header and footer (root layout) | `app/layout.tsx` | Single root layout | Move public chrome into a `(public)` route group (matches blueprint §09) |
| W-9 | No mobile navigation. Nav links are `hidden md:flex` with no menu button. | `SiteHeader.tsx` | — | Add a mobile menu |
| W-10 | Public `/login` is a dead form, and the header "Sign in" button links to it | `app/login/page.tsx`, `SiteHeader.tsx` | Starter | Remove both until reader accounts exist, or point staff to `/admin/login` |
| W-11 | Admin dashboard is static ("Scaffold" badges) | `admin/(protected)/page.tsx` | — | Real counts (drafts, pending review) come with the workflow |
| W-12 | Unused duplicate `components/admin/SectionTitle.tsx` (0 imports; different markup from `components/SectionTitle.tsx`) | — | — | Delete |
| W-13 | `apiPost` in `lib/api.ts` is unused | — | — | Remove, or keep for future reader auth |
| W-14 | Judgment detail fetches with `cache: "no-store"` while other public pages use `revalidate: 60`. The Articles list sets `force-dynamic`. Caching is inconsistent. | — | — | Pick one ISR policy for public content |
| W-15 | Server-action error handling is inconsistent: redirect re-throw logic is duplicated in 3 styles, and ART-6 and ACT-3 are bugs in it | admin actions | — | One shared `runAdminAction` helper |

---

## 10. SEO, metadata, sitemap and structured data

| Item | Status | Detail |
|---|---|---|
| Root metadata | Working | `metadataBase`, title template `%s \| LawAuthority`, description, robots index/follow |
| Per-page titles | **Partially Working** | Pages set titles that already end in "\| LawAuthority", and the template adds it again. Verified: `Legal Articles & Guides \| LawAuthority \| LawAuthority`. The same happens on judgments, dictionary, term detail and judgment detail. |
| Descriptions | Working | Lists and details set descriptions. Details use the excerpt, summary or definition. |
| Canonical URLs | Partially Working | Present on articles, dictionary, term and judgment detail. Missing on `/judgments`, `/acts` and `/`. |
| Open Graph | Partially Working | Article detail only (no image) |
| Sitemap | **Partially Working** | 5 static URLs only. No article, judgment or term URLs. `lastModified` is always "now", which the blueprint forbids ("never artificially refresh dates"). |
| News sitemap | Not Implemented | Blueprint §11 |
| robots.txt | Working | Disallows `/admin/` and `/login` and points to the sitemap |
| Structured data (JSON-LD) | **Not Implemented** | Verified: 0 `ld+json` blocks on article detail. The blueprint asks for Article / NewsArticle. |
| Author or reviewer display | Not Implemented | — |
| Drafts not indexed | Working | Public APIs filter `status: "published"` |

---

## 11. Error handling, security and environment

### 11.1 Error handling
- A central `errorHandler` maps `ZodError` to 400, `HttpError` to its status, and anything else to 500 (logged, generic message). Good.
- Judgments, Acts and the Legal Terms admin handlers write their own error JSON instead of throwing, so formats differ (A-2).
- Web `error.tsx`, `not-found.tsx` and `loading.tsx` exist. `error.tsx` hides the error details (good).
- There is no request ID or structured logging (blueprint §10).

### 11.2 Security controls present
- Helmet on the API
- CORS limited to `WEB_ORIGIN`
- Global rate limit of 120 requests per minute per IP, plus 10 per 15 minutes on auth routes
- `express.json` 1 MB limit
- bcrypt with 12 rounds
- Zod-validated environment, with a minimum JWT secret length of 32 (local secret is 64 characters)
- `.env` files are gitignored and not tracked (verified)
- HttpOnly cookie
- HTML sanitised on save (sanitize-html) and again on render (DOMPurify)
- External links get `rel="noopener noreferrer nofollow"`
- `server-only` guard on admin libraries

### 11.3 Weaknesses (ranked)

| Rank | ID | Weakness | Evidence |
|---|---|---|---|
| 1 | A-1 | Unescaped regex on a public endpoint: 500 and ReDoS | Verified 500 |
| 2 | S-1 | Legal approval and publication can be bypassed by any write role | Code |
| 3 | SEC-1 | **Global rate limit will throttle the whole public site in production.** Every public page is server-rendered, so all API calls come from the Next.js server's single IP. 120 requests per minute is shared across all visitors. `app.set("trust proxy")` is also not configured, so behind a load balancer every client shares one IP. | `app.ts` lines 41–48. _Inferred from architecture, not load-tested._ |
| 4 | S-3 | Suspended or demoted users keep API access until token expiry (≤ 15 minutes) | Code |
| 5 | SEC-2 | Dependency vulnerabilities: `next` (critical), `mongoose` (high), `zod` (high, API v3), `vitest`/`vite`/`tinypool` (critical/high, dev only), `body-parser`, `dompurify`, `postcss` (high, transitive) | `npm audit` |
| 6 | S-6 | Open self-registration endpoint | Code |
| 7 | A-5 | Debug logging of content metadata | Code |
| 8 | SEC-3 | The web app sets no security headers (no CSP, no frame-ancestors). Helmet protects only the JSON API. | `next.config.ts` |
| 9 | SEC-4 | Mixed Zod major versions: API uses v3, web uses v4. Shared schemas are impossible until aligned. | `package.json` files |
| 10 | S-8 | Admin password echoed when typed into `createAdmin` | Code |

### 11.4 Environment configuration

| Variable | Where | Notes |
|---|---|---|
| `NODE_ENV`, `PORT`, `WEB_ORIGIN`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`, `BCRYPT_ROUNDS` | API, validated by Zod | Good. `.env.example` matches. |
| `API_URL` | Web server only | **Not in `apps/web/.env.example`** (W-3) |
| `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL` | Web | `NEXT_PUBLIC_SITE_URL` is **not set** in `.env.local`, so `metadataBase` and the sitemap fall back to `localhost:3000`. In production that would produce wrong canonical and sitemap URLs if forgotten. |

---

## 12. Tests, build and deployment

| Area | Status | Detail |
|---|---|---|
| API tests | Partially Working | Vitest + Supertest. One health test, which passes. The test imports `app`, which validates env at import time, so tests need a populated `.env`. No database-backed tests. |
| Web tests | Not Implemented | No runner |
| API build | Working | `tsc` to `dist/` (gitignored) |
| Web build | **Broken** | W-1 and W-2 |
| CI | Not Implemented | No `.github/workflows` |
| Deployment | Not Implemented | No Dockerfile, PM2, Vercel or Render config. `docs/DEPLOYMENT.md` is a 9-line checklist and contains the env-var mistake in W-3. |
| Backups and monitoring | Not Implemented / Unknown | Nothing in the repository |

---

## 13. Duplicates, missing APIs and missing integrations

### 13.1 Duplicate code and models
- **Duplicate public routes:** `/judgments` and `/content/judgments`; `/acts` and `/content/acts`; `/legal-terms` and `/content/legal-terms` (A-3).
- **Repeated helpers:**
  - `slugify` ×2
  - `escapeRegex` (inline or named) ×5
  - duplicate-key detection ×4
  - `positiveInteger` ×2
  - pagination parsing in 4 different styles
  - Next redirect detection in 3 styles
- **Unused component:** `components/admin/SectionTitle.tsx` (W-12).
- **Unused action:** `updateActAction` (pending ACT-1).
- **No duplicate Mongoose models were found.** Each collection has exactly one model.

### 13.2 Missing APIs (no code exists)
- Sections (public and admin)
- Sources (admin CRUD and picker search)
- Categories (admin CRUD)
- Users and Roles management
- Review actions: submit, approve, reject, request revision
- Versions and restore
- Audit log
- Publishing: schedule, publish, unpublish
- News
- Research items
- Case summaries
- Notifications (government notices)
- Search
- AI agents and runs
- Token refresh

### 13.3 Missing frontend integrations
- Admin Act edit page (ACT-1)
- Public Act detail and Section pages
- Source picker and category select in the article editor
- Reviewer workspace or review queue
- Public pagination on all lists
- Public search
- Mobile navigation
- Real dashboard data

### 13.4 Incomplete workflows
- **Article publish:** requires a source, but sources cannot be added in the UI (ART-4).
- **Editorial review:** reviewers cannot act (S-1b). Authors cannot log in (S-2).
- **Legal approval tied to a version:** does not exist (D-6, D-7).
- **Correcting published content:** editing unpublishes it (ART-2). No versioning.

---

## 14. Repository vs. blueprint

| Blueprint item | Blueprint state | Repository reality |
|---|---|---|
| Stack and monorepo (§03) | Existing | **Confirmed** |
| `adminApi` / `apiGet` client pattern | Existing | **Confirmed** (`lib/admin-api.ts`, `lib/api.ts`) |
| 8 models (§03) | Recorded | **Confirmed**, all 8 present. Section and Source have no API. |
| Content GET endpoints | Verify coverage | **Confirmed** for articles, article detail, categories, acts, judgments and terms. Plus duplicate `/content/*` routes. |
| Legal dictionary admin and public | Verify end-to-end | **Present**. Public pages render. Admin code-verified. Build blocked by W-1. |
| Admin auth | Verify behaviour | **Works** by code and redirect check. No loop path found. 15-minute hard expiry. |
| Articles editor HTML payload | Reported issue | **Confirmed problem:** sanitiser strips editor features (ART-1) |
| Acts edit-page 404 | Reported issue | **Confirmed; root cause found** (ACT-1) |
| Legal terms en/hi/gu, statuses, slug validation | Discussed | en/hi/gu as a single select per record, draft/published/archived, slug regex: **present**. Translations not linked (D-5). |
| Next.js build errors (missing exports, metadata) | Reported issue | **Still present** in a different form: invalid page export plus type errors (W-1, W-2) |
| RBAC and permission catalogue (§06) | Proposed | Not Implemented. Coarse role lists only. |
| Workflow statuses (§05, 12 states) | Proposed | Not Implemented. 3–5 states, freely editable. |
| ContentVersion / ReviewRecord / AuditLog | Proposed | Not Implemented |
| News, ResearchItem, CaseSummary, Notification | Proposed | Not Implemented |
| Publishing guard and scheduling, Redis/BullMQ | Proposed | Not Implemented |
| AI agents, runs and guardrails | Proposed | Not Implemented. No AI code or dependencies. |
| Search | Proposed | Not Implemented |
| `(public)` route group, `middleware.ts`, `packages/shared-*` | Proposed structure | Not present |
| Request IDs, consistent envelopes (§10) | Proposed | Partially. The error envelope exists but is not used everywhere. No request IDs. |
| SEO: JSON-LD, news sitemap, genuine dates (§11) | Proposed | Not Implemented. The sitemap uses fake "now" dates. |
| `docs/CONTENT_WORKFLOW.md`, `AI_GOVERNANCE.md`, `DATABASE_SCHEMA.md`, `SECURITY.md` | Proposed | Not present |

---

## 15. Unknowns

| Item | Why unknown |
|---|---|
| Admin create, edit and delete end-to-end in a browser | No admin login performed (would require creating a database user) |
| Whether existing database documents violate current schemas (for example old article statuses) | Only public, published records were read |
| Production hosting, domains, backups, monitoring | Nothing in the repository; not provided |
| Behaviour under load (SEC-1) | Not load-tested; inferred from code and architecture |
| Remote `origin/development` contents vs. local | Local `development` is at the same single commit as `main`; remote not fetched |
