import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "../../config/env.js";
import { User } from "../../models/User.js";

/**
 * Isolated in-memory MongoDB for integration tests. Each test file starts
 * its own server, so tests never touch a real database.
 */
let server: MongoMemoryServer | undefined;

export async function startTestDb(): Promise<void> {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri(), { dbName: "lawauthority_test" });
  // Build unique indexes (slug, email) so duplicate-key behaviour is real.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.syncIndexes()),
  );
}

export async function stopTestDb(): Promise<void> {
  await mongoose.disconnect();
  await server?.stop();
  server = undefined;
}

export async function clearTestDb(): Promise<void> {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

type Role = "reader" | "author" | "reviewer" | "editor" | "admin";

/**
 * Create a user directly in the test database and return a bearer token in
 * the same format the auth service issues. (Logging in through the API is
 * covered by its own tests and is rate limited.)
 */
export async function createUserWithToken(
  role: Role,
  overrides: { status?: "active" | "suspended"; email?: string } = {},
) {
  const user = await User.create({
    name: `${role} user`,
    email: overrides.email ?? `${role}-${new mongoose.Types.ObjectId()}@test.local`,
    passwordHash: "not-used-in-these-tests",
    role,
    status: overrides.status ?? "active",
  });

  const token = jwt.sign(
    { role: user.role, email: user.email },
    env.JWT_ACCESS_SECRET,
    { subject: String(user._id), expiresIn: "15m" },
  );

  return { user, token, auth: `Bearer ${token}` };
}
