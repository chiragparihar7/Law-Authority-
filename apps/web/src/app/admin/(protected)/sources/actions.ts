"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";

const LIST_PATH = "/admin/sources";
const SOURCE_TYPES = ["official", "court", "government", "secondary", "other"];

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function readSourceForm(formData: FormData, path: string, forUpdate: boolean) {
  const title = text(formData, "title");
  const url = text(formData, "url");
  const sourceType = text(formData, "sourceType") || "official";
  const publisher = text(formData, "publisher");
  const accessedAt = text(formData, "accessedAt");
  const reliabilityNotes = text(formData, "reliabilityNotes");

  if (title.length < 3) fail(path, "Title must contain at least 3 characters.");
  if (!SOURCE_TYPES.includes(sourceType)) fail(path, "Select a valid source type.");

  let validUrl = false;
  try {
    const parsed = new URL(url);
    validUrl = parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    validUrl = false;
  }
  if (!validUrl) fail(path, "Enter a valid http or https source URL.");

  if (accessedAt && Number.isNaN(Date.parse(accessedAt))) {
    fail(path, "Enter a valid accessed date.");
  }

  // On update, empty strings clear optional fields; on create they are omitted.
  const optional = (value: string) => (value ? value : forUpdate ? "" : undefined);

  return {
    title,
    url,
    sourceType,
    publisher: optional(publisher),
    accessedAt: optional(accessedAt),
    reliabilityNotes: optional(reliabilityNotes),
  };
}

export async function createSourceAction(formData: FormData) {
  const path = `${LIST_PATH}/new`;
  const body = readSourceForm(formData, path, false);

  const result = await adminApi<{ _id: string }>("/admin/sources", {
    method: "POST",
    body,
  });

  if (!result.ok) fail(path, result.message ?? "Unable to create the source.");

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?success=${encodeURIComponent("Source created.")}`);
}

export async function updateSourceAction(formData: FormData) {
  const id = text(formData, "id");
  if (!/^[a-f\d]{24}$/i.test(id)) fail(LIST_PATH, "Invalid source ID.");

  const path = `${LIST_PATH}/${id}`;
  const body = readSourceForm(formData, path, true);

  const result = await adminApi(`/admin/sources/${id}`, {
    method: "PATCH",
    body,
  });

  if (!result.ok) fail(path, result.message ?? "Unable to update the source.");

  revalidatePath(LIST_PATH);
  redirect(`${path}?saved=1`);
}
