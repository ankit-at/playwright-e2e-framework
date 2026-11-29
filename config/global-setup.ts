import { randomInt, randomUUID } from "node:crypto";
import fs from "node:fs";
import { assertSecrets, envName, fakerSeed, isSecretName, seedEnvPath } from "./env";

/**
 * Write FAKER_SEED=<seed> into seed.env, replacing an existing FAKER_SEED line
 * and keeping every other line, so the next run repeats this run's data.
 */
function recordSeed(seed: number): void {
  const line = `FAKER_SEED=${seed}`;
  const current = fs.existsSync(seedEnvPath) ? fs.readFileSync(seedEnvPath, "utf8") : "";
  const pattern = /^\s*FAKER_SEED\s*=.*$/m;
  const next = pattern.test(current)
    ? current.replace(pattern, line)
    : `${current}${current && !current.endsWith("\n") ? "\n" : ""}` +
      `# Seed of the last run, recorded by config/global-setup.ts. Delete this line for fresh random data.\n${line}\n`;
  if (next !== current) fs.writeFileSync(seedEnvPath, next);
}

/**
 * Runs once before the whole test run (not for `playwright test --list`).
 * Stops the run up front with a readable message if a credential is missing,
 * instead of letting dozens of tests fail later with blank-login errors.
 */
export default function globalSetup(): void {
  console.log(`[config] Target environment: ${envName}`);

  // One id per run, inherited by every worker. Data the run creates is titled
  // "E2E-<run id> …" (test-data/factories.ts), so teardown deletes only this
  // run's records — never those of another run (or CI shard) still in progress.
  process.env.E2E_RUN_ID ??= randomUUID().slice(0, 6);
  console.log(`[config] Run id: ${process.env.E2E_RUN_ID}`);

  // Every run is seeded: FAKER_SEED from the shell / CI / .env / seed.env, or a
  // fresh random one. Workers inherit it through process.env (like E2E_RUN_ID),
  // and it is recorded in seed.env so the next run reproduces this run's data.
  const seed = fakerSeed ?? randomInt(0, 2 ** 31);
  process.env.FAKER_SEED = String(seed);
  console.log(`[config] Faker seed: ${seed}${fakerSeed === undefined ? " (new random seed)" : ""}`);
  try {
    recordSeed(seed);
    console.log(`[config] Seed recorded in seed.env`);
  } catch (err) {
    console.warn(`[config] Could not record the seed in seed.env: ${(err as Error).message}`);
  }

  if (process.env.SKIP_SECRETS_CHECK === "1") {
    console.log("[config] SKIP_SECRETS_CHECK=1: credential check skipped");
    return;
  }
  // Jobs that run a subset of the suite (e.g. the performance job) list only the
  // secrets they receive: REQUIRED_SECRETS=RSA_EMAIL,RSA_PASSWORD
  const subset = process.env.REQUIRED_SECRETS?.split(",").map((n) => n.trim()).filter(Boolean);
  if (subset?.length) {
    const unknown = subset.filter((n) => !isSecretName(n));
    if (unknown.length) throw new Error(`REQUIRED_SECRETS has unknown names: ${unknown.join(", ")}`);
    assertSecrets(subset.filter(isSecretName));
    return;
  }
  assertSecrets();
}
