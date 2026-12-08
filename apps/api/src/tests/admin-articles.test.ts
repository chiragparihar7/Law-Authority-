import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { Article } from "../models/Article.js";
import { Source } from "../models/Source.js";
import { clearTestDb, createUserWithToken, startTestDb, stopTestDb } from "./helpers/testDb.js";

type Auth = Awaited<ReturnType<typeof createUserWithToken>>;

let editor: Auth;
let reviewer: Auth;

const admin = (method: "post" | "patch" | "get", path: string, who: Auth) =>
  request(app)[method](`/api/v1/admin${path}`).set("Authorization", who.auth);

async function createArticle(extra: Record<string, unknown> = {}) {
  const source = await Source.create({
    title: "Official source",
    url: "https://example.gov.in/source",
    sourceType: "government",
  });

  return admin("post", "/articles", editor).send({
    title: "Canonical URL article",
    slug: `canonical-article-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
    excerpt: "An excerpt that is long enough to pass validation.",
    body: "<p>Content.</p>",
    sources: [String(source._id)],
    ...extra,
  });
}

describe("article canonical URL", () => {
  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    editor = await createUserWithToken("editor");
    reviewer = await createUserWithToken("reviewer");
  });

  it("persists an https canonical URL on create and returns it", async () => {
    const created = await createArticle({ canonicalUrl: "https://example.org/original" });

    expect(created.status).toBe(201);
    expect(created.body.data.canonicalUrl).toBe("https://example.org/original");

    const fetched = await admin("get", `/articles/${created.body.data._id}`, editor);
    expect(fetched.body.data.canonicalUrl).toBe("https://example.org/original");
  });

  it.each(["javascript:alert(1)", "ftp://example.org/file", "not a url", "/relative/path"])(
    "rejects %j",
    async (canonicalUrl) => {
      const created = await createArticle({ canonicalUrl });
      expect(created.status).toBe(400);
    },
  );

  it("updates and clears the canonical URL without changing status or version", async () => {
    const created = await createArticle();
    const id = created.body.data._id as string;

    const set = await admin("patch", `/articles/${id}`, editor).send({
      canonicalUrl: "http://example.org/a",
    });
    expect(set.status).toBe(200);
    expect(set.body.data.canonicalUrl).toBe("http://example.org/a");
    expect(set.body.data.contentVersion).toBe(1);
    expect(set.body.meta.materialChange).toBe(false);

    const cleared = await admin("patch", `/articles/${id}`, editor).send({ canonicalUrl: "" });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.canonicalUrl).toBeUndefined();

    const stored = await Article.findById(id).lean();
    expect(stored?.canonicalUrl).toBeUndefined();
  });

  it("can be changed on a published article (SEO field, not legal content)", async () => {
    const created = await createArticle();
    const id = created.body.data._id as string;

    expect((await admin("post", `/articles/${id}/submit`, editor)).status).toBe(200);
    expect(
      (await admin("post", `/articles/${id}/approve`, reviewer).send({ contentVersion: 1 })).status,
    ).toBe(200);
    expect((await admin("post", `/articles/${id}/publish`, editor)).status).toBe(200);

    const edited = await admin("patch", `/articles/${id}`, editor).send({
      canonicalUrl: "https://example.org/canonical",
    });
    expect(edited.status).toBe(200);
    expect(edited.body.data.status).toBe("published");

    const publicResponse = await request(app).get(
      `/api/v1/articles/${created.body.data.slug}`,
    );
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.canonicalUrl).toBe("https://example.org/canonical");
  });
});

describe("article body formatting survives saving", () => {
  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    editor = await createUserWithToken("editor");
  });

  const richBody =
    '<h2 style="text-align:center">Background</h2>' +
    "<p><strong>Bold</strong> <em>italic</em> <u>underline</u></p>" +
    "<ul><li><p>Point</p></li></ul><ol><li><p>Step</p></li></ol>" +
    "<blockquote><p>Quote</p></blockquote>" +
    '<p><a href="https://indiacode.nic.in" target="_blank" rel="noopener noreferrer nofollow">India Code</a></p>' +
    '<img src="https://example.org/a.png" alt="Diagram" class="article-image" />' +
    '<table class="article-table"><tbody><tr><td colspan="1" rowspan="1"><p>Cell</p></td></tr></tbody></table>';

  it("stores and returns the editor's supported HTML unchanged on create and update", async () => {
    const created = await createArticle({ body: richBody });
    expect(created.status).toBe(201);
    expect(created.body.data.body).toBe(richBody);

    const id = created.body.data._id as string;
    const updatedBody = richBody.replace("Background", "Facts");
    const updated = await admin("patch", `/articles/${id}`, editor).send({ body: updatedBody });
    expect(updated.status).toBe(200);
    expect(updated.body.data.body).toBe(updatedBody);

    const stored = await Article.findById(id).lean();
    expect(stored?.body).toBe(updatedBody);
  });

  it("strips unsafe markup on save and rejects a body that is empty afterwards", async () => {
    const created = await createArticle({
      body: '<p onclick="x()">Safe</p><script>alert(1)</script>',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.body).toBe("<p>Safe</p>");

    const empty = await createArticle({ body: "<script>alert(1)</script>" });
    expect(empty.status).toBe(400);
  });
});
