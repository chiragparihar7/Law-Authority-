import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { Judgment } from "../models/Judgment.js";
import { buildJudgmentFilter } from "../modules/content/admin-judgments.controller.js";
import { createUserWithToken, startTestDb, stopTestDb } from "./helpers/testDb.js";

/**
 * Regression tests for audit finding A-1: judgment search/court input was
 * passed to MongoDB `$regex` unescaped, so `?search=(` returned HTTP 500 and
 * crafted patterns could cause catastrophic backtracking (ReDoS).
 */
describe("judgment search input handling", () => {
  let editorAuth: string;

  beforeAll(async () => {
    await startTestDb();

    await Judgment.create([
      {
        title: "State (Gujarat) v. Example Traders [Test]",
        slug: "state-gujarat-v-example-traders",
        court: "Test High Court",
        sourceUrl: "https://example.org/judgment-1",
        status: "published",
      },
      {
        title: "Plain Title Without Symbols",
        slug: "plain-title-without-symbols",
        court: "Another Court",
        sourceUrl: "https://example.org/judgment-2",
        status: "published",
      },
      {
        title: "Unpublished (draft) judgment",
        slug: "unpublished-draft-judgment",
        court: "Test High Court",
        sourceUrl: "https://example.org/judgment-3",
        status: "draft",
      },
    ]);

    ({ auth: editorAuth } = await createUserWithToken("editor"));
  });

  afterAll(stopTestDb);

  describe("public GET /api/v1/content/judgments", () => {
    it.each(["(", ")", "[", "*", "+", "?", "\\", "{1,", "|"])(
      "returns 200 (not 500) for search=%j",
      async (search) => {
        const response = await request(app)
          .get("/api/v1/content/judgments")
          .query({ search });

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.data)).toBe(true);
      },
    );

    it("returns 200 for a special-character court filter", async () => {
      const response = await request(app)
        .get("/api/v1/content/judgments")
        .query({ court: "[" });

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
    });

    it("treats regex metacharacters as literal text", async () => {
      const literal = await request(app)
        .get("/api/v1/content/judgments")
        .query({ search: "(Gujarat)" });

      expect(literal.status).toBe(200);
      expect(literal.body.data.map((j: { slug: string }) => j.slug)).toEqual([
        "state-gujarat-v-example-traders",
      ]);

      // ".*" must not act as a wildcard that matches everything.
      const wildcard = await request(app)
        .get("/api/v1/content/judgments")
        .query({ search: ".*" });

      expect(wildcard.status).toBe(200);
      expect(wildcard.body.data).toEqual([]);
    });

    it("handles a catastrophic-backtracking pattern quickly", async () => {
      const started = Date.now();
      const response = await request(app)
        .get("/api/v1/content/judgments")
        .query({ search: "(a+)+$" });

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(Date.now() - started).toBeLessThan(2_000);
    });

    it("rejects over-long search input with 400", async () => {
      const response = await request(app)
        .get("/api/v1/content/judgments")
        .query({ search: "a".repeat(101) });

      expect(response.status).toBe(400);
    });

    it("never returns unpublished judgments, even when they match", async () => {
      const response = await request(app)
        .get("/api/v1/content/judgments")
        .query({ search: "draft" });

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
    });
  });

  describe("admin GET /api/v1/admin/judgments", () => {
    it("returns 200 (not 500) for special-character search and court", async () => {
      const response = await request(app)
        .get("/api/v1/admin/judgments")
        .set("Authorization", editorAuth)
        .query({ search: "(", court: "[" });

      expect(response.status).toBe(200);
    });

    it("returns pagination in `meta`, which the admin list reads", async () => {
      const response = await request(app)
        .get("/api/v1/admin/judgments")
        .set("Authorization", editorAuth)
        .query({ page: 2, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
      expect(response.body.data).toHaveLength(1);
    });
  });

  describe("public judgments pagination", () => {
    it("returns pagination in `meta` counting published judgments only", async () => {
      const response = await request(app)
        .get("/api/v1/content/judgments")
        .query({ page: 1, limit: 1 });

      expect(response.status).toBe(200);
      expect(response.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
    });
  });

  describe("buildJudgmentFilter", () => {
    it("escapes metacharacters in every regex it builds", () => {
      const filter = buildJudgmentFilter({ search: "a(b", court: "[x]" }) as {
        court: { $regex: string };
        $or: Array<Record<string, { $regex: string }>>;
      };

      expect(filter.court.$regex).toBe("\\[x\\]");
      for (const clause of filter.$or) {
        expect(Object.values(clause)[0].$regex).toBe("a\\(b");
      }
    });
  });
});
