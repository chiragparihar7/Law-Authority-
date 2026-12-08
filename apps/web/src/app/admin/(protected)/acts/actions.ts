
"use server";

import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";

function readActForm(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? "").trim();

  const payload: Record<string, string | number | undefined> = {
    title: text("title"),
    shortTitle: text("shortTitle") || undefined,
    slug: text("slug"),
    actNumber: text("actNumber") || undefined,
    jurisdiction: text("jurisdiction"),
    state: text("state") || undefined,
    officialSourceUrl: text("officialSourceUrl") || undefined,
    enactmentDate: text("enactmentDate") || undefined,
    effectiveFrom: text("effectiveFrom") || undefined,
    sourceAccessedAt: text("sourceAccessedAt") || undefined,
    notes: text("notes") || undefined,
  };

  const year = text("year");

  if (year) {
    const parsedYear = Number(year);

    if (!Number.isInteger(parsedYear) || parsedYear < 1) {
      throw new Error("Please enter a valid year.");
    }

    payload.year = parsedYear;
  }

  if (!payload.title) {
    throw new Error("Act title is required.");
  }

  if (!payload.slug) {
    throw new Error("Act slug is required.");
  }

  if (!payload.jurisdiction) {
    throw new Error("Please select a jurisdiction.");
  }

  return payload;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to save the Act. Check the API server logs.";
}

/**
 * Next.js redirect() throws internally.
 * Re-throw redirect signals instead of treating them as API errors.
 */
function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}


export async function createActAction(formData: FormData) {
  "use server";

  try {
    const payload = readActForm(formData);

   const result = await adminApi("/admin/acts", {
  method: "POST",
  body: payload,
});

    if (!result.ok) {
      console.error("[Create Act] API rejected request:", result);

      redirect(
        `/admin/acts/new?error=${encodeURIComponent(
          result.message ?? "Failed to create Act.",
        )}`,
      );
    }
  } catch (error) {
    if (isNextRedirect(error)) {
      throw error;
    }

    console.error("[Create Act] Failed:", error);

    redirect(
      `/admin/acts/new?error=${encodeURIComponent(errorMessage(error))}`,
    );
  }

  redirect("/admin/acts?success=created");
}

export async function updateActAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect("/admin/acts?error=Missing%20Act%20ID");
  }

  try {
    const payload = readActForm(formData);

    const result = await adminApi(
  `/admin/acts/${encodeURIComponent(id)}`,
  {
    method: "PATCH",
    body: payload,
  },
);

    if (!result.ok) {
      console.error("[Update Act] API rejected request:", result);

      redirect(
        `/admin/acts/${encodeURIComponent(id)}/edit?error=${encodeURIComponent(
          result.message ?? "Failed to update Act.",
        )}`,
      );
    }
  } catch (error) {
    if (isNextRedirect(error)) {
      throw error;
    }

    console.error("[Update Act] Failed:", error);

    redirect(
      `/admin/acts/${encodeURIComponent(id)}/edit?error=${encodeURIComponent(
        errorMessage(error),
      )}`,
    );
  }

  redirect(`/admin/acts/${encodeURIComponent(id)}?saved=1`);
}

export async function deleteActAction(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect("/admin/acts?error=Missing%20Act%20ID");
  }

  // adminApi() never throws for HTTP errors: it reports them through `ok`.
  // Check it so a refused or failed delete is not reported as a success.
  const result = await adminApi(`/admin/acts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  if (!result.ok) {
    redirect(
      `/admin/acts?error=${encodeURIComponent(
        result.message ?? "Unable to delete this Act.",
      )}`,
    );
  }

  redirect("/admin/acts?success=deleted");
}


