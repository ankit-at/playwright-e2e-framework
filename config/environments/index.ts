import type { EnvironmentConfig } from "./types";
import { qa } from "./qa";

/** Every environment the suite can target, selected with ENV=<name>. */
export const environments = { qa } satisfies Record<string, EnvironmentConfig>;

export type EnvName = keyof typeof environments;
export type { EnvironmentConfig };
