import { BasePage } from "../base.page";

/**
 * EventHubPage — base for every page object of the EventHub web app. Routes are
 * relative ("/events"); the host comes from the `eventhub` project's baseURL
 * (playwright.config.ts), so the same page objects work in any environment.
 */
export class EventHubPage extends BasePage {}
