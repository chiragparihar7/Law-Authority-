"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";

const LIST_PATH = "/admin/judgments";

function textValue(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function optionalValue(formData: FormData, key: string) {
  const value = textValue(formData, key);
  return value || undefined;
}

function buildJudgmentPayload(formData: FormData) {
  const title = textValue(formData, "title");
  const court = textValue(formData, "court");
  const sourceUrl = textValue(formData, "sourceUrl");
  const decisionDate = textValue(formData, "decisionDate");
  const status = textValue(formData, "status") || "draft";

  if (title.length < 5) {
    throw new Error("Title must contain at least 5 characters.");
  }

  if (court.length < 2) {
    throw new Error("Please enter the court name.");
  }

  if (!sourceUrl) {
    throw new Error("Please enter the original source URL.");
  }

  try {
    new URL(sourceUrl);
  } catch {
    throw new Error("Please enter a valid source URL.");
  }

  if (!["draft", "published", "archived"].includes(status)) {
    throw new Error("Invalid judgment status.");
  }

  if (decisionDate && Number.isNaN(Date.parse(decisionDate))) {
    throw new Error("Please enter a valid decision date.");
  }

  const bench = textValue(formData, "bench")
    .split(/\r?\n|,/)
    .map((name) => name.trim())
    .filter(Boolean);

  if (bench.length > 20) {
    throw new Error("A maximum of 20 bench members is allowed.");
  }

  return {
    title,
    slug: optionalValue(formData, "slug"),
    court,
    caseNumber: optionalValue(formData, "caseNumber"),
    citation: optionalValue(formData, "citation"),
    neutralCitation: optionalValue(formData, "neutralCitation"),
    decisionDate: decisionDate || undefined,
    bench,
    summary: optionalValue(formData, "summary"),
    judgmentText: textValue(formData, "judgmentText"),
    sourceUrl,
    status,
  };
}

function errorUrl(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createJudgmentAction(formData: FormData) {
  let payload: ReturnType<typeof buildJudgmentPayload>;

  try {
    payload = buildJudgmentPayload(formData);
  } catch (error) {
    errorUrl(
      "/admin/judgments/new",
      error instanceof Error ? error.message : "Invalid form data.",
    );
  }

  const result = await adminApi<unknown>("/admin/judgments", {
    method: "POST",
    body: payload,
  });

  if (!result.ok) {
    console.error(
      "Create judgment failed:",
      JSON.stringify(
        {
          status: result.status,
          message: result.message,
          details: result.details,
        },
        null,
        2,
      ),
    );

    errorUrl(
      "/admin/judgments/new",
      result.message ?? "Unable to create judgment.",
    );
  }
  revalidatePath(LIST_PATH);
  redirect(
    `${LIST_PATH}?success=${encodeURIComponent("Judgment created successfully.")}`,
  );
}

export async function updateJudgmentAction(formData: FormData) {
  const id = textValue(formData, "id");

  if (!/^[a-f\d]{24}$/i.test(id)) {
    errorUrl(LIST_PATH, "Invalid judgment ID.");
  }

  let payload: ReturnType<typeof buildJudgmentPayload>;

  try {
    payload = buildJudgmentPayload(formData);
  } catch (error) {
    errorUrl(
      `${LIST_PATH}/${id}`,
      error instanceof Error ? error.message : "Invalid form data.",
    );
  }

  const result = await adminApi<unknown>(`/admin/judgments/${id}`, {
    method: "PATCH",
    body: payload,
  });

  if (!result.ok) {
    errorUrl(
      `${LIST_PATH}/${id}`,
      result.message ?? "Unable to update judgment.",
    );
  }

  revalidatePath(LIST_PATH);
  revalidatePath(`${LIST_PATH}/${id}`);

  redirect(
    `${LIST_PATH}?success=${encodeURIComponent("Judgment updated successfully.")}`,
  );
}

export async function deleteJudgmentAction(formData: FormData) {
  const id = textValue(formData, "id");

  if (!/^[a-f\d]{24}$/i.test(id)) {
    errorUrl(LIST_PATH, "Invalid judgment ID.");
  }

  const result = await adminApi<unknown>(`/admin/judgments/${id}`, {
    method: "DELETE",
  });

  if (!result.ok) {
    errorUrl(
      `${LIST_PATH}/${id}`,
      result.message ?? "Unable to delete judgment.",
    );
  }

  revalidatePath(LIST_PATH);
  redirect(
    `${LIST_PATH}?success=${encodeURIComponent("Judgment deleted successfully.")}`,
  );
}
