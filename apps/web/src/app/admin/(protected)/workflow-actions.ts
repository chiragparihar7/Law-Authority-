"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";

/**
 * Single server action behind every legal-review button in the admin UI.
 * The API enforces who may perform each transition; this action only
 * validates the form and forwards it.
 */
const CONTENT_TYPES = {
  articles: "/articles",
  judgments: "/judgments",
  acts: "/acts",
  "legal-terms": "/legal-dictionary",
} as const;

const ACTIONS = [
  "submit",
  "approve",
  "reject",
  "publish",
  "unpublish",
  "archive",
  "restore",
] as const;

type ContentTypePath = keyof typeof CONTENT_TYPES;
type WorkflowAction = (typeof ACTIONS)[number];

function safeReturnPath(value: string): string {
  const path = value.split("?")[0] ?? "";
  return path.startsWith("/admin/") && !path.startsWith("//") ? path : "/admin";
}

export async function workflowAction(formData: FormData) {
  const contentType = String(formData.get("contentType") ?? "");
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const returnTo = safeReturnPath(String(formData.get("returnTo") ?? ""));

  const fail = (message: string): never =>
    redirect(`${returnTo}?error=${encodeURIComponent(message)}`);

  if (!(contentType in CONTENT_TYPES)) fail("Unknown content type.");
  if (!/^[a-f\d]{24}$/i.test(id)) fail("Invalid content ID.");
  if (!(ACTIONS as readonly string[]).includes(action)) fail("Unknown action.");

  const body: Record<string, unknown> = {};

  if (action === "approve" || action === "reject") {
    const contentVersion = Number(formData.get("contentVersion"));
    if (!Number.isInteger(contentVersion) || contentVersion < 1) {
      fail("Missing content version. Reload the page and try again.");
    }
    body.contentVersion = contentVersion;

    const text = String(formData.get(action === "reject" ? "reason" : "note") ?? "").trim();

    if (action === "reject") {
      if (text.length < 10) {
        fail("Give the reason for rejection (at least 10 characters).");
      }
      body.reason = text;
    } else if (text) {
      body.note = text;
    }
  }

  const result = await adminApi(
    `/admin/${contentType}/${id}/${action as WorkflowAction}`,
    { method: "POST", body },
  );

  if (!result.ok) {
    fail(result.message ?? `Unable to ${action} this content.`);
  }

  // Public pages change when content is published or unpublished.
  const publicPath = CONTENT_TYPES[contentType as ContentTypePath];
  revalidatePath(publicPath);
  revalidatePath(`${publicPath}/[slug]`, "page");

  redirect(`${returnTo}?workflow=${action}`);
}
