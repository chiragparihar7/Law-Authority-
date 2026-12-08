
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = createInterface({ input, output });

async function main() {
  try {
    const name = (await rl.question("Admin name: ")).trim();
    const email = (await rl.question("Admin email: "))
      .trim()
      .toLowerCase();
    const password = await rl.question("Admin password (hidden input is not enabled): ");

    if (!name || !email || password.length < 12) {
      throw new Error("Name and email are required; password must be at least 12 characters.");
    }

    await mongoose.connect(env.MONGODB_URI);

    const existing = await User.findOne({ email }).select("+passwordHash");

    if (existing) {
      throw new Error(
        "This email already exists. No account was changed. Use a separate admin email or promote an account through a controlled administrative process.",
      );
    }

    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
      status: "active",
    });

    console.log(`Admin account created: ${user.email}`);
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => undefined);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Admin creation failed.");
  process.exitCode = 1;
});
