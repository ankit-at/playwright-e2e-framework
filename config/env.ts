//
// Runtime environment: which environment to target (ENV) and the login secrets,
// both read from the process environment and validated with zod.
//
// Secrets come from a gitignored .env file locally, or from GitHub Actions /
// Jenkins secrets in CI (see .env.example). They are parsed leniently at import
// time so that secret-free commands (`playwright test --list`, type-check, the
// CI `validate` job) still work, and strictly by assertSecrets(), which the
// global setup calls before any test runs.
//
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
import { environments, type EnvName, type EnvironmentConfig } from "./environments";

// .env holds the secrets; seed.env holds non-secret run settings (FAKER_SEED).
// dotenv never overrides a variable that is already set, so the shell / CI wins,
// then .env, then seed.env. Both files are gitignored and optional.
/** Non-secret run settings; global-setup records each run's FAKER_SEED here. */
export const seedEnvPath = path.resolve(__dirname, "..", "seed.env");

dotenv.config({ path: [path.resolve(__dirname, "..", ".env"), seedEnvPath], quiet: true });

const envNames = Object.keys(environments) as [EnvName, ...EnvName[]];

const envNameSchema = z.enum(envNames).default("qa");

const required = z.string({ error: "is not set" }).trim().min(1, "is empty");

/** Every secret the suite needs. Keep in sync with .env.example. */
const secretsSchema = z.object({
  RSA_EMAIL: required,
  RSA_PASSWORD: required,
  PROTO_USER: required,
  PROTO_PASS: required,
  YAHOO_EMAIL: required,
  YAHOO_PASSWORD: required,
  GMAIL_EMAIL: required,
  GMAIL_PASSWORD: required,
});

export type Secrets = z.infer<typeof secretsSchema>;
type SecretName = keyof Secrets;

const secretNames = Object.keys(secretsSchema.shape) as SecretName[];

export const isSecretName = (name: string): name is SecretName =>
  (secretNames as string[]).includes(name);

/** The selected environment name. Throws immediately on an unknown ENV. */
export const envName: EnvName = (() => {
  const result = envNameSchema.safeParse(process.env.ENV || undefined);
  if (!result.success) {
    throw new Error(
      `Unknown ENV "${process.env.ENV}". Available environments: ${envNames.join(", ")}`,
    );
  }
  return result.data;
})();

/**
 * FAKER_SEED (optional, from .env or CI): a non-negative integer that makes the
 * faker data in test-data/factories.ts the same on every run. Unset means
 * random data. Throws immediately on a value that is not an integer.
 */
export const fakerSeed: number | undefined = (() => {
  const raw = process.env.FAKER_SEED?.trim();
  if (!raw) return undefined;
  const result = z.coerce.number().int().nonnegative().safeParse(raw);
  if (!result.success) {
    throw new Error(`FAKER_SEED must be a non-negative integer, got "${raw}"`);
  }
  return result.data;
})();

/** Non-secret URLs and data for the selected environment. */
export const environment: EnvironmentConfig = environments[envName];

/**
 * Secrets as read at import time. A missing secret is an empty string here;
 * assertSecrets() is what turns that into a clear failure before tests run.
 */
export const secrets: Secrets = Object.fromEntries(
  secretNames.map((name) => [name, (process.env[name] ?? "").trim()]),
) as Secrets;

/**
 * Fail fast, listing every missing secret by name (never by value).
 * @param names the secrets to check; defaults to all of them
 */
export function assertSecrets(names: SecretName[] = secretNames): void {
  const subset = secretsSchema.pick(
    Object.fromEntries(names.map((n) => [n, true])) as Partial<Record<SecretName, true>>,
  );
  const result = subset.safeParse(process.env);
  if (result.success) return;

  const lines = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
  throw new Error(
    [
      `Missing test credentials for ENV=${envName}:`,
      ...lines,
      "Set them in .env (copy .env.example) or as CI secrets.",
      "To run only tests that need no login, set SKIP_SECRETS_CHECK=1.",
    ].join("\n"),
  );
}
