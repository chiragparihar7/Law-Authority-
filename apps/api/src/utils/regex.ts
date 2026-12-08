/**
 * Escape a user-supplied string so it can be used as a literal inside a
 * MongoDB `$regex` / `RegExp` without being interpreted as a pattern.
 *
 * Never pass raw request input into `$regex`: characters such as `(` or `[`
 * make the pattern invalid (HTTP 500), and crafted patterns can cause
 * catastrophic backtracking (ReDoS).
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Case-insensitive "contains" filter for a literal search string. */
export function containsInsensitive(value: string) {
  return { $regex: escapeRegex(value), $options: "i" };
}
