import path from "node:path";

/**
 * Where setup projects save logged-in sessions (storageState) for the app
 * projects to reuse. The folder is gitignored: these files hold live tokens.
 */
const AUTH_DIR = path.resolve(__dirname, "..", "playwright", ".auth");

export const authState = {
  eventhub: path.join(AUTH_DIR, "eventhub.json"),
  client: path.join(AUTH_DIR, "client.json"),
} as const;
