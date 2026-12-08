
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";

const LIST_PATH = "/admin/terms";

function textValue(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function optionalValue(
  formData: FormData,
  key: string,
): string | undefined {
  const value = textValue(formData, key);
  return value || undefined;
}

function errorUrl(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function buildLegalTermPayload(formData: FormData) {
  const term = textValue(formData, "term");
  const slug = optionalValue(formData, "slug");
  const definition = textValue(formData, "definition");
  const language = textValue(formData, "language") || "en";
  const sourceUrl = optionalValue(formData, "sourceUrl");
  const status = textValue(formData, "status") || "draft";

  if (!term || term.length > 120) {
    throw new Error("Term is required and must not exceed 120 characters.");
  }

  if (!definition || definition.length > 5000) {
    throw new Error(
      "Definition is required and must not exceed 5,000 characters.",
    );
  }

  if (
    slug &&
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    throw new Error(
      "Slug must contain lowercase letters, numbers, and hyphens only.",
    );
  }

  if (!["en", "hi", "gu"].includes(language)) {
    throw new Error("Please select a supported language.");
  }

  if (!["draft", "published", "archived"].includes(status)) {
    throw new Error("Invalid publication status.");
  }

  if (sourceUrl) {
    try {
      const parsedUrl = new URL(sourceUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error();
      }
    } catch {
      throw new Error("Please enter a valid HTTP or HTTPS source URL.");
    }
  }

  return {
    term,
    ...(slug ? { slug } : {}),
    definition,
    language,
    ...(sourceUrl ? { sourceUrl } : {}),
    status,
  };
}

export async function createLegalTermAction(formData: FormData) {
  let payload: ReturnType<typeof buildLegalTermPayload>;

  try {
    payload = buildLegalTermPayload(formData);
  } catch (error) {
    errorUrl(
      "/admin/terms/new",
      error instanceof Error ? error.message : "Invalid form data.",
    );
  }

  const result = await adminApi<unknown>("/admin/legal-terms", {
    method: "POST",
    body: payload,
  });

  if (!result.ok) {
    console.error("Create legal term failed:", {
      status: result.status,
      message: result.message,
      data: result.data,
      meta: result.meta,
    });

    errorUrl(
      "/admin/terms/new",
      result.message ?? "Unable to create legal term.",
    );
  }

  revalidatePath(LIST_PATH);
  revalidatePath("/terms");

  redirect(
    `${LIST_PATH}?success=${encodeURIComponent("Legal term created successfully.")}`,
  );
}

export async function updateLegalTermAction(formData: FormData) {
  const id = textValue(formData, "id");

  if (!/^[a-f\d]{24}$/i.test(id)) {
    errorUrl(LIST_PATH, "Invalid legal term ID.");
  }

  let payload: ReturnType<typeof buildLegalTermPayload>;

  try {
    payload = buildLegalTermPayload(formData);
  } catch (error) {
    errorUrl(
      `${LIST_PATH}/${id}`,
      error instanceof Error ? error.message : "Invalid form data.",
    );
  }

  const result = await adminApi<unknown>(`/admin/legal-terms/${id}`, {
    method: "PATCH",
    body: payload,
  });

  if (!result.ok) {
    console.error("Update legal term failed:", {
      status: result.status,
      message: result.message,
      data: result.data,
      meta: result.meta,
    });

    errorUrl(
      `${LIST_PATH}/${id}`,
      result.message ?? "Unable to update legal term.",
    );
  }

  revalidatePath(LIST_PATH);
  revalidatePath(`${LIST_PATH}/${id}`);
  revalidatePath("/terms");

  redirect(
    `${LIST_PATH}?success=${encodeURIComponent("Legal term updated successfully.")}`,
  );
}

export async function deleteLegalTermAction(formData: FormData) {
  const id = textValue(formData, "id");

  if (!/^[a-f\d]{24}$/i.test(id)) {
    errorUrl(LIST_PATH, "Invalid legal term ID.");
  }

  const result = await adminApi<unknown>(`/admin/legal-terms/${id}`, {
    method: "DELETE",
  });

  if (!result.ok) {
    console.error("Delete legal term failed:", {
      status: result.status,
      message: result.message,
      data: result.data,
      meta: result.meta,
    });

    errorUrl(
      `${LIST_PATH}/${id}`,
      result.message ?? "Unable to delete legal term.",
    );
  }

  revalidatePath(LIST_PATH);
  revalidatePath("/terms");

  redirect(
    `${LIST_PATH}?success=${encodeURIComponent("Legal term deleted successfully.")}`,
  );
}
