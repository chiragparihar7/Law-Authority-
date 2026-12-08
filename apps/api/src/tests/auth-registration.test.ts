import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";

describe("public registration", () => {
  it("is disabled: POST /auth/register is not routed", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      name: "Someone",
      email: "someone@example.com",
      password: "a-long-enough-password",
    });

    expect(response.status).toBe(404);
  });
});
