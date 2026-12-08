import { SectionTitle } from "@/components/SectionTitle";
export const metadata = { title: "Sign in" };
export default function LoginPage() {
  return (
    <div className="container-page max-w-lg py-16">
      <SectionTitle
        eyebrow="Account"
        title="Sign in"
        description="Authentication UI is a starter. Connect it to the API and add secure refresh-session handling before production."
      />
      <div className="mt-8 rounded-2xl border border-legal-border bg-white p-6 shadow-soft">
        <form className="grid gap-4">
          <label className="grid gap-2 text-sm font-semibold">
            Email
            <input
              type="email"
              autoComplete="email"
              className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-legal-blue"
              placeholder="you@example.com"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Password
            <input
              type="password"
              autoComplete="current-password"
              className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-legal-blue"
              placeholder="Enter password"
            />
          </label>
          <button
            type="button"
            className="rounded-lg bg-legal-blue px-4 py-3 font-bold text-white"
          >
            Sign-in integration pending
          </button>
          <p className="text-xs leading-5 text-slate-500">
            Do not store tokens in localStorage for a production sensitive
            application. Prefer secure HttpOnly cookies and server-managed
            sessions.
          </p>
        </form>
      </div>
    </div>
  );
}
