import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Tests must never use the developer's real database or secrets.
    // These values are set before src/config/env.ts loads; dotenv does not
    // override variables that already exist. Database tests connect to an
    // in-memory MongoDB (see src/tests/helpers/testDb.ts).
    env: {
      NODE_ENV: "test",
      PORT: "5999", // supertest never binds this port

      WEB_ORIGIN: "http://localhost:3000",
      MONGODB_URI: "mongodb://127.0.0.1:1/never-used-by-tests",
      JWT_ACCESS_SECRET: "test-only-secret-0123456789abcdef0123456789",
      JWT_ACCESS_TTL: "15m",
      BCRYPT_ROUNDS: "10",
    },
    // The first run downloads a MongoDB binary for mongodb-memory-server.
    hookTimeout: 180_000,
    testTimeout: 30_000,
    fileParallelism: false,
  },
});
