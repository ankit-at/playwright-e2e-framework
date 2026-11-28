import { assertSecrets, envName, isSecretName } from "./env";

/**
 * Runs once before the whole test run (not for `playwright test --list`).
 * Stops the run up front with a readable message if a credential is missing,
 * instead of letting dozens of tests fail later with blank-login errors.
 */
export default function globalSetup(): void {
  console.log(`[config] Target environment: ${envName}`);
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
