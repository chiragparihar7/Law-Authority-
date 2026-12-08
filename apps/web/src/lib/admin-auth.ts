
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_URL =
  process.env.API_URL ?? "http://localhost:5000/api/v1";

export type AdminRole = "admin" | "editor" | "reviewer";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

const ALLOWED_ROLES: AdminRole[] = [
  "admin",
  "editor",
  "reviewer",
];

export async function getAdminUser(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("lawauthority_admin_token")?.value;

  if (!token) return null;

  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) return null;

    const result = await response.json();
    const user = result?.data?.user;

    if (
      !user ||
      !ALLOWED_ROLES.includes(user.role) ||
      user.status !== "active" ||
      typeof user.id !== "string" ||
      typeof user.name !== "string" ||
      typeof user.email !== "string"
    ) {
      return null;
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as AdminRole,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();

  if (!user) {
    redirect("/admin/login");
  }

  return user;
}
