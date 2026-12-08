import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { Article } from "../models/Article.js";
import { Source } from "../models/Source.js";
import { clearTestDb, createUserWithToken, startTestDb, stopTestDb } from "./helpers/testDb.js";

type Auth = Awaited<ReturnType<typeof createUserWithToken>>;

let editor: Auth;
let author: Auth;
let reviewer: Auth;
let reader: Auth;

const call = (method: "get" | "post" | "patch" | "delete", path: string, who: Auth) =>
  request(app)[method](`/api/v1/admin/sources${path}`).set("Authorization", who.auth);

const validSource = {
  title: "Code of Criminal Procedure, 1973 (India Code)",
  publisher: "Legislative Department",
  url: "https://www.indiacode.nic.in/",
  sourceType: "official",
};

describe("admin sources API", () => {
  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    editor = await createUserWithToken("editor");
    author = await createUserWithToken("author");
    reviewer = await createUserWithToken("reviewer");
    reader = await createUserWithToken("reader");
  });

  it("requires authentication", async () => {
    expect((await request(app).get("/api/v1/admin/sources")).status).toBe(401);
  });

  it("refuses readers", async () => {
    expect((await call("get", "", reader)).status).toBe(403);
    expect((await call("post", "", reader).send(validSource)).status).toBe(403);
  });

  it("lets authors create and reviewers read, but only editors/admins update", async () => {
    const created = await call("post", "", author).send(validSource);
    expect(created.status).toBe(201);
    const id = created.body.data._id as string;

    expect((await call("get", `/${id}`, reviewer)).status).toBe(200);
    expect((await call("patch", `/${id}`, author).send({ publisher: "x" })).status).toBe(403);
    expect((await call("patch", `/${id}`, editor).send({ publisher: "x" })).status).toBe(200);
  });

  it.each(["javascript:alert(1)", "ftp://example.org", "not-a-url"])(
    "rejects source URL %j",
    async (url) => {
      const response = await call("post", "", editor).send({ ...validSource, url });
      expect(response.status).toBe(400);
    },
  );

  it("lists with literal (regex-safe) search and pagination meta", async () => {
    await Source.create([
      { ...validSource, title: "Source (one)" },
      { ...validSource, title: "Source two" },
    ]);

    const literal = await call("get", "", editor).query({ search: "(one)" });
    expect(literal.status).toBe(200);
    expect(literal.body.data).toHaveLength(1);

    const special = await call("get", "", editor).query({ search: "(" });
    expect(special.status).toBe(200);

    const paged = await call("get", "", editor).query({ limit: 1 });
    expect(paged.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
  });

  it("has no delete endpoint", async () => {
    const source = await Source.create(validSource);
    const response = await call("delete", `/${source._id}`, editor);
    expect(response.status).toBe(404);
    expect(await Source.countDocuments()).toBe(1);
  });

  it("refuses identity changes to a source cited by a published article", async () => {
    const source = await Source.create(validSource);
    await Article.create({
      title: "Published article",
      slug: "published-article",
      excerpt: "An excerpt that is long enough to pass validation.",
      body: "<p>Body</p>",
      author: editor.user._id,
      sources: [source._id],
      status: "published",
    });

    const urlChange = await call("patch", `/${source._id}`, editor).send({
      url: "https://example.org/other",
    });
    expect(urlChange.status).toBe(409);
    expect(urlChange.body.error.code).toBe("SOURCE_IN_USE");

    // Non-identity fields can still be maintained.
    const notes = await call("patch", `/${source._id}`, editor).send({
      reliabilityNotes: "Checked against the gazette copy.",
    });
    expect(notes.status).toBe(200);
  });

  it("allows identity changes when only draft articles cite the source", async () => {
    const source = await Source.create(validSource);
    await Article.create({
      title: "Draft article",
      slug: "draft-article",
      excerpt: "An excerpt that is long enough to pass validation.",
      body: "<p>Body</p>",
      author: editor.user._id,
      sources: [source._id],
      status: "draft",
    });

    const response = await call("patch", `/${source._id}`, editor).send({
      url: "https://example.org/other",
    });
    expect(response.status).toBe(200);
    expect(response.body.data.url).toBe("https://example.org/other");
  });
});
