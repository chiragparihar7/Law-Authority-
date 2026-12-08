    
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const API_URL =
  process.env.API_URL ?? "http://localhost:5000/api/v1";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      !("email" in body) ||
      !("password" in body) ||
      typeof body.email !== "string" ||
      typeof body.password !== "string" ||
      !body.email.trim() ||
      !body.password
    ) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 },
      );
    }

    const response = await fetch(`${API_URL}/auth/admin/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: body.email.trim().toLowerCase(),
        password: body.password,
      }),
      cache: "no-store",
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            result?.error?.message ?? "Unable to sign in.",
        },
        { status: response.status },
      );
    }

    const accessToken = result?.data?.accessToken;
    const user = result?.data?.user;

    if (
      typeof accessToken !== "string" ||
      !user ||
      !["admin", "editor", "reviewer"].includes(user.role) ||
      typeof user.id !== "string"
    ) {
      return NextResponse.json(
        { message: "Admin authentication failed." },
        { status: 403 },
      );
    }

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    res.cookies.set("lawauthority_admin_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });

    return res;
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the authentication server." },
      { status: 502 },
    );
  }
}
