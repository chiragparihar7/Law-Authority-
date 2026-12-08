import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

async function main() {
  await connectDatabase();
  const server = app.listen(env.PORT, () =>
    console.info(`API listening on :${env.PORT}`),
  );
  const shutdown = (signal: string) => {
    console.info(`${signal} received; shutting down`);
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
main().catch((error) => {
  console.error("Startup failed", error);
  process.exit(1);
});
