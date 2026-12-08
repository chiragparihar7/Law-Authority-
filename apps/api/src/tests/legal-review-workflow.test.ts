import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { Act } from "../models/Act.js";
import { Article } from "../models/Article.js";
import { Judgment } from "../models/Judgment.js";
import { LegalTerm } from "../models/LegalTerm.js";
import { ReviewRecord } from "../models/ReviewRecord.js";
import { Source } from "../models/Source.js";
import { User } from "../models/User.js";
import {
  clearTestDb,
  createUserWithToken,
  startTestDb,
  stopTestDb,
} from "./helpers/testDb.js";

/**
 * Legal governance rules (CLAUDE.md §4; approved Phase 1 package §6):
 * - authors, editors and admins cannot bypass legal review
 * - only the legal reviewer can approve or reject
 * - approval is recorded and bound to the reviewed content version
 * - legally material changes invalidate an approval
 * - a rejection cannot be overridden by an administrator
 */
type Auth = { auth: string; user: { _id: unknown } };

let admin: Auth;
let editor: Auth;
let author: Auth;
let reviewer: Auth;
let reader: Auth;

async function seedUsers() {
  admin = await createUserWithToken("admin");
  editor = await createUserWithToken("editor");
  author = await createUserWithToken("author");
  reviewer = await createUserWithToken("reviewer");
  reader = await createUserWithToken("reader");
}

const post = (path: string, who: Auth, body: object = {}) =>
  request(app).post(`/api/v1/admin${path}`).set("Authorization", who.auth).send(body);

const patch = (path: string, who: Auth, body: object) =>
  request(app).patch(`/api/v1/admin${path}`).set("Authorization", who.auth).send(body);

async function createArticle(overrides: Record<string, unknown> = {}) {
  const source = await Source.create({
    title: "Official source",
    url: "https://example.gov.in/source",
    sourceType: "government",
  });

  const response = await post("/articles", editor, {
    title: "A reviewed legal article",
    slug: `reviewed-article-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
    excerpt: "An excerpt that is long enough to pass validation.",
    body: "<p>Original legal content.</p>",
    sources: [String(source._id)],
    ...overrides,
  });

  expect(response.status).toBe(201);
  return response.body.data as { _id: string; contentVersion: number; status: string };
}

async function approvedArticle() {
  const article = await createArticle();
  expect((await post(`/articles/${article._id}/submit`, editor)).status).toBe(200);
  const approved = await post(`/articles/${article._id}/approve`, reviewer, {
    contentVersion: 1,
  });
  expect(approved.status).toBe(200);
  return article._id;
}

describe("legal review workflow", () => {
  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    await seedUsers();
  });

  describe("no bypass of legal review", () => {
    it("new content is always created as a draft", async () => {
      const article = await createArticle();
      expect(article.status).toBe("draft");

      // Judgment create ignores a supplied status.
      const judgment = await post("/judgments", editor, {
        title: "Example v. State",
        court: "Test Court",
        sourceUrl: "https://example.org/j",
        status: "published",
      });
      expect(judgment.status).toBe(201);
      expect(judgment.body.data.status).toBe("draft");

      // Act create ignores a supplied status.
      const act = await post("/acts", editor, {
        title: "Example Act",
        slug: "example-act",
        jurisdiction: "central",
        status: "published",
      });
      expect(act.status).toBe(201);
      expect(act.body.data.status).toBe("draft");
    });

    it("article PATCH rejects a status field (400)", async () => {
      const article = await createArticle();

      for (const who of [admin, editor]) {
        const response = await patch(`/articles/${article._id}`, who, {
          status: "published",
        });
        expect(response.status).toBe(400);
      }

      expect((await Article.findById(article._id).lean())!.status).toBe("draft");
    });

    it("judgment, act and legal-term PATCH cannot change status", async () => {
      const judgment = await Judgment.create({
        title: "Example v. State",
        slug: "example-v-state",
        court: "Test Court",
        sourceUrl: "https://example.org/j",
      });
      const act = await Act.create({ title: "Act", slug: "act", jurisdiction: "central" });
      const term = await LegalTerm.create({ term: "Term", slug: "term", definition: "Def" });

      await patch(`/judgments/${judgment._id}`, admin, { status: "published" });
      await patch(`/acts/${act._id}`, admin, { status: "published" });
      await patch(`/legal-terms/${term._id}`, admin, { status: "published" });

      expect((await Judgment.findById(judgment._id).lean())!.status).toBe("draft");
      expect((await Act.findById(act._id).lean())!.status).toBe("draft");
      expect((await LegalTerm.findById(term._id).lean())!.status).toBe("draft");
    });

    it("admin and editor cannot publish a draft or content under review", async () => {
      const article = await createArticle();

      for (const who of [admin, editor]) {
        const response = await post(`/articles/${article._id}/publish`, who);
        expect(response.status).toBe(409);
        expect(response.body.error.code).toBe("INVALID_TRANSITION");
      }

      await post(`/articles/${article._id}/submit`, editor);
      const inReview = await post(`/articles/${article._id}/publish`, admin);
      expect(inReview.status).toBe(409);
    });

    it("only reviewers can approve or reject; others get 403", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);

      for (const who of [admin, editor, author, reader]) {
        const approve = await post(`/articles/${article._id}/approve`, who, {
          contentVersion: 1,
        });
        expect(approve.status).toBe(403);

        const reject = await post(`/articles/${article._id}/reject`, who, {
          contentVersion: 1,
          reason: "Not a reviewer, should not be allowed.",
        });
        expect(reject.status).toBe(403);
      }

      expect((await Article.findById(article._id).lean())!.status).toBe("in_review");
    });

    it("reviewers cannot publish (separation of duties)", async () => {
      const id = await approvedArticle();
      const response = await post(`/articles/${id}/publish`, reviewer);
      expect(response.status).toBe(403);
    });

    it("content published before the review workflow cannot be republished without review", async () => {
      // Simulates legacy data: published, no approval record.
      const legacy = await Judgment.create({
        title: "Legacy v. State",
        slug: "legacy-v-state",
        court: "Test Court",
        sourceUrl: "https://example.org/legacy",
        status: "published",
      });

      const unpublished = await post(`/judgments/${legacy._id}/unpublish`, admin);
      expect(unpublished.status).toBe(200);
      expect(unpublished.body.data.status).toBe("draft");

      expect((await post(`/judgments/${legacy._id}/publish`, admin)).status).toBe(409);
    });
  });

  describe("reviewer decisions are recorded and version-bound", () => {
    it("approve records reviewer, version, hash and snapshot", async () => {
      const id = await approvedArticle();

      const article = await Article.findById(id).lean();
      expect(article!.status).toBe("approved");
      expect(String(article!.approval!.reviewer)).toBe(String(reviewer.user._id));
      expect(article!.approval!.contentVersion).toBe(1);
      expect(article!.approval!.contentHash).toMatch(/^[a-f0-9]{64}$/);

      const records = await ReviewRecord.find({ contentId: id }).lean();
      expect(records).toHaveLength(1);
      expect(records[0].decision).toBe("approved");
      expect(String(records[0].reviewer)).toBe(String(reviewer.user._id));
      expect(records[0].contentVersion).toBe(1);
      expect(records[0].contentHash).toBe(article!.approval!.contentHash);
      expect(records[0].snapshot).toMatchObject({
        title: "A reviewed legal article",
        body: "<p>Original legal content.</p>",
      });
      expect(String(article!.approval!.reviewRecord)).toBe(String(records[0]._id));
    });

    it("approval of a stale version is refused (409)", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);

      // Content changes while under review -> version 2.
      const edit = await patch(`/articles/${article._id}`, editor, {
        body: "<p>Revised during review.</p>",
      });
      expect(edit.status).toBe(200);
      expect(edit.body.data.contentVersion).toBe(2);
      expect(edit.body.data.status).toBe("in_review");

      const stale = await post(`/articles/${article._id}/approve`, reviewer, {
        contentVersion: 1,
      });
      expect(stale.status).toBe(409);
      expect(stale.body.error.code).toBe("STALE_VERSION");

      const current = await post(`/articles/${article._id}/approve`, reviewer, {
        contentVersion: 2,
      });
      expect(current.status).toBe(200);
    });

    it("rejection requires a reason and is recorded", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);

      const noReason = await post(`/articles/${article._id}/reject`, reviewer, {
        contentVersion: 1,
      });
      expect(noReason.status).toBe(400);

      const rejected = await post(`/articles/${article._id}/reject`, reviewer, {
        contentVersion: 1,
        reason: "Section reference must be verified against the official text.",
      });
      expect(rejected.status).toBe(200);
      expect(rejected.body.data.status).toBe("rejected");
      expect(rejected.body.data.lastReview.reason).toContain("Section reference");

      const records = await ReviewRecord.find({ contentId: article._id }).lean();
      expect(records.map((r) => r.decision)).toEqual(["rejected"]);
    });

    it("review history endpoint lists decisions", async () => {
      const id = await approvedArticle();
      const response = await request(app)
        .get(`/api/v1/admin/articles/${id}/reviews`)
        .set("Authorization", admin.auth);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].reviewer.email).toBeTruthy();
      expect(response.body.data[0].snapshot).toBeUndefined();
    });

    it("ReviewRecord is append-only", async () => {
      const id = await approvedArticle();
      await expect(
        ReviewRecord.updateOne({ contentId: id }, { $set: { decision: "rejected" } }),
      ).rejects.toThrow(/append-only/);
      await expect(ReviewRecord.deleteMany({ contentId: id })).rejects.toThrow(/append-only/);
    });
  });

  describe("rejections cannot be overridden", () => {
    it("admin cannot publish or approve rejected content", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);
      await post(`/articles/${article._id}/reject`, reviewer, {
        contentVersion: 1,
        reason: "Not legally accurate as written.",
      });

      expect((await post(`/articles/${article._id}/publish`, admin)).status).toBe(409);
      expect(
        (await post(`/articles/${article._id}/approve`, admin, { contentVersion: 1 })).status,
      ).toBe(403);
      expect(
        (await patch(`/articles/${article._id}`, admin, { status: "approved" })).status,
      ).toBe(400);

      const stored = await Article.findById(article._id).lean();
      expect(stored!.status).toBe("rejected");
      expect(stored!.approval).toBeUndefined();
    });

    it("rejected content returns only through a fresh review", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);
      await post(`/articles/${article._id}/reject`, reviewer, {
        contentVersion: 1,
        reason: "Needs a correct statutory citation.",
      });

      await patch(`/articles/${article._id}`, editor, { body: "<p>Corrected.</p>" });
      const resubmitted = await post(`/articles/${article._id}/submit`, editor);
      expect(resubmitted.status).toBe(200);
      expect(resubmitted.body.data.status).toBe("in_review");

      // Still cannot publish until the reviewer approves the new version.
      expect((await post(`/articles/${article._id}/publish`, admin)).status).toBe(409);
      await post(`/articles/${article._id}/approve`, reviewer, { contentVersion: 2 });
      expect((await post(`/articles/${article._id}/publish`, admin)).status).toBe(200);
    });
  });

  describe("approval invalidation on material change", () => {
    it("a material edit after approval withdraws the approval", async () => {
      const id = await approvedArticle();

      const edit = await patch(`/articles/${id}`, editor, {
        excerpt: "A materially different excerpt for the same article.",
      });
      expect(edit.status).toBe(200);
      expect(edit.body.meta.approvalWithdrawn).toBe(true);
      expect(edit.body.data.status).toBe("draft");
      expect(edit.body.data.contentVersion).toBe(2);
      expect(edit.body.data.approval).toBeUndefined();

      expect((await post(`/articles/${id}/publish`, admin)).status).toBe(409);
    });

    it("changing sources is a material change", async () => {
      const id = await approvedArticle();
      const other = await Source.create({ title: "Other", url: "https://example.org/other" });

      const edit = await patch(`/articles/${id}`, editor, { sources: [String(other._id)] });
      expect(edit.body.meta.approvalWithdrawn).toBe(true);
    });

    it("a presentation-only edit keeps the approval", async () => {
      const id = await approvedArticle();

      const edit = await patch(`/articles/${id}`, editor, {
        seoTitle: "Better SEO title",
        tags: ["bail"],
      });
      expect(edit.status).toBe(200);
      expect(edit.body.meta.approvalWithdrawn).toBe(false);
      expect(edit.body.data.status).toBe("approved");

      expect((await post(`/articles/${id}/publish`, admin)).status).toBe(200);
    });

    it("published content cannot be changed materially, and is never silently unpublished", async () => {
      const id = await approvedArticle();
      expect((await post(`/articles/${id}/publish`, editor)).status).toBe(200);

      const material = await patch(`/articles/${id}`, editor, {
        body: "<p>Unreviewed change.</p>",
      });
      expect(material.status).toBe(409);
      expect(material.body.error.code).toBe("PUBLISHED_CONTENT_LOCKED");

      const stored = await Article.findById(id).lean();
      expect(stored!.status).toBe("published");
      expect(stored!.body).toBe("<p>Original legal content.</p>");

      const presentation = await patch(`/articles/${id}`, editor, { seoTitle: "New SEO" });
      expect(presentation.status).toBe(200);
      expect(presentation.body.data.status).toBe("published");
    });

    it("unpublishing unchanged approved content keeps the approval for republishing", async () => {
      const id = await approvedArticle();
      await post(`/articles/${id}/publish`, admin);

      const unpublished = await post(`/articles/${id}/unpublish`, admin);
      expect(unpublished.body.data.status).toBe("approved");
      expect((await post(`/articles/${id}/publish`, admin)).status).toBe(200);
    });

    it("judgment: material field change after approval withdraws it", async () => {
      const judgment = await Judgment.create({
        title: "Example v. State",
        slug: "example-v-state-2",
        court: "Test Court",
        sourceUrl: "https://example.org/j2",
      });
      await post(`/judgments/${judgment._id}/submit`, editor);
      await post(`/judgments/${judgment._id}/approve`, reviewer, { contentVersion: 1 });

      const edit = await patch(`/judgments/${judgment._id}`, editor, {
        decisionDate: "2024-05-01",
      });
      expect(edit.status).toBe(200);
      expect(edit.body.meta.approvalWithdrawn).toBe(true);
      expect(edit.body.data.status).toBe("draft");
    });
  });

  describe("server-side role checks use the database, not just the token", () => {
    it("a suspended reviewer cannot approve with a still-valid token", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);
      await User.updateOne({ _id: reviewer.user._id }, { status: "suspended" });

      const response = await post(`/articles/${article._id}/approve`, reviewer, {
        contentVersion: 1,
      });
      expect(response.status).toBe(403);
    });

    it("a reviewer demoted in the database cannot approve", async () => {
      const article = await createArticle();
      await post(`/articles/${article._id}/submit`, editor);
      await User.updateOne({ _id: reviewer.user._id }, { role: "editor" });

      const response = await post(`/articles/${article._id}/approve`, reviewer, {
        contentVersion: 1,
      });
      expect(response.status).toBe(403);
    });
  });

  describe("publishing requirements", () => {
    it("an article without sources cannot be published", async () => {
      const article = await createArticle({ sources: [] });
      await post(`/articles/${article._id}/submit`, editor);
      await post(`/articles/${article._id}/approve`, reviewer, { contentVersion: 1 });

      const response = await post(`/articles/${article._id}/publish`, admin);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("PUBLISH_REQUIREMENTS_NOT_MET");
    });

    it.each([
      ["judgments", () =>
        Judgment.create({
          title: "Full flow v. State",
          slug: `full-flow-${Math.random()}`.replace(".", ""),
          court: "Test Court",
          sourceUrl: "https://example.org/full",
        })],
      ["acts", () =>
        Act.create({
          title: "Full Flow Act",
          slug: `full-flow-act-${Math.random()}`.replace(".", ""),
          jurisdiction: "central",
          officialSourceUrl: "https://example.gov.in/act",
        })],
      ["legal-terms", () =>
        LegalTerm.create({
          term: "Full flow",
          slug: `full-flow-term-${Math.random()}`.replace(".", ""),
          definition: "Definition",
        })],
    ])("%s: submit -> approve -> publish works end to end", async (path, create) => {
      const doc = await create();
      expect((await post(`/${path}/${doc._id}/submit`, editor)).status).toBe(200);
      expect(
        (await post(`/${path}/${doc._id}/approve`, reviewer, { contentVersion: 1 })).status,
      ).toBe(200);
      const published = await post(`/${path}/${doc._id}/publish`, admin);
      expect(published.status).toBe(200);
      expect(published.body.data.status).toBe("published");
    });

    it("an Act without an official source URL cannot be published", async () => {
      const act = await Act.create({ title: "No Source Act", slug: "no-source", jurisdiction: "central" });
      await post(`/acts/${act._id}/submit`, editor);
      await post(`/acts/${act._id}/approve`, reviewer, { contentVersion: 1 });
      expect((await post(`/acts/${act._id}/publish`, admin)).status).toBe(400);
    });
  });
});
