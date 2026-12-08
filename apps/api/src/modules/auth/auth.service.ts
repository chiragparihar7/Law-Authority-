
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../../models/User.js";
import { env } from "../../config/env.js";
import { HttpError } from "../../utils/httpError.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

const ADMIN_ALLOWED_ROLES = ["admin", "editor", "reviewer"] as const;

function safeUser(user: {
  _id: unknown;
  name: string;
  email: string;
  role: string;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function verifyCredentials(input: LoginInput) {
  const user = await User.findOne({
    email: input.email.toLowerCase(),
  }).select("+passwordHash");

  if (
    !user ||
    !(await bcrypt.compare(input.password, user.passwordHash))
  ) {
    throw new HttpError(
      401,
      "INVALID_CREDENTIALS",
      "Email or password is incorrect",
    );
  }

  if (user.status !== "active") {
    throw new HttpError(
      403,
      "ACCOUNT_SUSPENDED",
      "This account is suspended",
    );
  }

  return user;
}

function createAccessToken(user: {
  _id: unknown;
  email: string;
  role: string;
}) {
  return jwt.sign(
    { role: user.role, email: user.email },
    env.JWT_ACCESS_SECRET,
    {
      subject: String(user._id),
      expiresIn: env.JWT_ACCESS_TTL as jwt.SignOptions["expiresIn"],
    },
  );
}

export async function register(input: RegisterInput) {
  const email = input.email.toLowerCase();

  if (await User.exists({ email })) {
    throw new HttpError(
      409,
      "EMAIL_IN_USE",
      "An account with this email already exists",
    );
  }

  const passwordHash = await bcrypt.hash(
    input.password,
    env.BCRYPT_ROUNDS,
  );

  const user = await User.create({
    name: input.name,
    email,
    passwordHash,
    role: "reader",
  });

  return { user: safeUser(user) };
}

export async function login(input: LoginInput) {
  const user = await verifyCredentials(input);
  const accessToken = createAccessToken(user);

  return {
    accessToken,
    user: safeUser(user),
  };
}

export async function adminLogin(input: LoginInput) {
  const user = await verifyCredentials(input);

  if (
    !ADMIN_ALLOWED_ROLES.includes(
      user.role as (typeof ADMIN_ALLOWED_ROLES)[number],
    )
  ) {
    throw new HttpError(
      403,
      "ADMIN_ACCESS_DENIED",
      "You are not authorized to access the admin panel",
    );
  }

  const accessToken = createAccessToken(user);

  return {
    accessToken,
    user: safeUser(user),
  };
}

export async function getCurrentUser(id: string) {
  const user = await User.findById(id).select(
    "name email role status",
  );

  if (!user) {
    throw new HttpError(404, "USER_NOT_FOUND", "User not found");
  }

  if (user.status !== "active") {
    throw new HttpError(
      403,
      "ACCOUNT_SUSPENDED",
      "This account is suspended",
    );
  }

  return {
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  };
}
