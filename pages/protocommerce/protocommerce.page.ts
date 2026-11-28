import { BasePage } from "../base.page";

/**
 * ProtoCommercePage — base for the "loginpagePractise" app. The host comes from
 * the `protocommerce` project's baseURL (playwright.config.ts).
 */
export class ProtoCommercePage extends BasePage {
  readonly path = "/loginpagePractise";
}
