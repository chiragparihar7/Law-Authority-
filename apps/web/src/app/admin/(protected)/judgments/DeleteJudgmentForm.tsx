
"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteJudgmentAction } from "./actions";

function DeleteButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Deleting..." : "Delete judgment"}
    </button>
  );
}

export function DeleteJudgmentForm({ id }: { id: string }) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <form
      action={deleteJudgmentAction}
      onSubmit={(event) => {
        if (!confirmed) {
          event.preventDefault();
          setConfirmed(true);
        }
      }}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="id" value={id} />

      {confirmed && (
        <p className="text-sm text-red-700">
          Are you sure? Click Delete judgment again to confirm.
        </p>
      )}

      <DeleteButton />
    </form>
  );
}
