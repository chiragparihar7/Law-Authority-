
import "server-only";

import { cookies } from "next/headers";

const API_URL =
  process.env.API_URL ?? "http://localhost:5000/api/v1";

type AdminApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
};

type ApiResult<T> = {
  ok: boolean;
  status: number;
  data?: T;
  meta?: unknown;
  message?: string;
  details?: unknown;
};

export async function adminApi<T>(
  path: string,
  options: AdminApiOptions = {},
): Promise<ApiResult<T>> {
  const cookieStore = await cookies();
  const token = cookieStore.get("lawauthority_admin_token")?.value;

  if (!token) {
    return {
      ok: false,
      status: 401,
      message: "Your session has expired. Please sign in again.",
    };
  }

  try {
    const response = await fetch(
      `${API_URL}${path.startsWith("/") ? path : `/${path}`}`,
      {
        method: options.method ?? "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body !== undefined
            ? { "Content-Type": "application/json" }
            : {}),
        },
        ...(options.body !== undefined
          ? { body: JSON.stringify(options.body) }
          : {}),
        cache: "no-store",
      },
    );

    const result = await response.json().catch(() => null);

    const apiResult: ApiResult<T> = {
      ok: response.ok,
      status: response.status,
      data: result?.data as T | undefined,
      meta: result?.meta,
      message:
        result?.error?.message ??
        result?.message ??
        (response.ok ? undefined : `API request failed (${response.status}).`),
      details: result?.error?.details,
    };

    if (!response.ok) {
      console.error("[Admin API] Request failed:", {
        path,
        method: options.method ?? "GET",
        status: response.status,
        message: apiResult.message,
        details: apiResult.details,
      });
    }

    return apiResult;
  } catch (error) {
    console.error("[Admin API] Connection error:", error);

    return {
      ok: false,
      status: 503,
      message: "Unable to connect to the LawAuthority API.",
    };
  }
}
