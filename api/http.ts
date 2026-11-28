import type { APIResponse } from "@playwright/test";
import type { z } from "zod";

/**
 * Turn an API response into typed, validated data, or fail with a clear message.
 *
 *   const { token } = await expectJson(res, AuthResponse, "POST /auth/login");
 *
 * - A non-2xx status fails immediately: "POST /auth/login returned HTTP 500: <message>"
 *   instead of a confusing `undefined` several steps later.
 * - The body is checked against a zod schema (the API contract). A missing field
 *   or wrong type fails with the field path, e.g. "data[0].id: expected number",
 *   so an API change is reported where it happens.
 *
 * Error messages never include the raw body: some responses echo personal data
 * (booking customer email/phone), and CI logs of this repo are public. Only the
 * API's own `message`/`error` text and the schema's field paths are reported.
 */
export async function expectJson<T>(
  res: APIResponse,
  schema: z.ZodType<T>,
  label: string,
): Promise<T> {
  const body: unknown = await res.json().catch(() => undefined);

  if (!res.ok()) {
    throw new Error(`${label} returned HTTP ${res.status()}${apiMessage(body)}`);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 5)
      .map((i) => `  - ${i.path.join(".") || "(body)"}: ${i.message}`);
    throw new Error(`${label} response does not match the expected contract:\n${issues.join("\n")}`);
  }
  return parsed.data;
}

/** The API's own error text, if the body has one. */
function apiMessage(body: unknown): string {
  if (body && typeof body === "object") {
    const { message, error } = body as { message?: unknown; error?: unknown };
    const text = typeof message === "string" ? message : typeof error === "string" ? error : "";
    if (text) return `: ${text.slice(0, 200)}`;
  }
  return "";
}
