//
// The single entry point every spec imports `test` and `expect` from.
//
// mergeTests() combines the per-app fixture sets into one `test`, so a spec can
// ask for any page object or API client by name, e.g. a client page and an
// EventHub API client in the same test, without choosing a fixture file.
// Fixtures stay lazy: a test only builds the ones it lists in its signature.
// Fixture names must be unique across the merged sets (hence clientLoginPage,
// eventHubLoginPage, protoLoginPage).
//
import { mergeTests, expect } from "@playwright/test";
import { clientTest } from "./client.fixtures";
import { eventHubTest } from "./eventhub.fixtures";
import { protoCommerceTest } from "./protocommerce.fixtures";
import { practiceTest } from "./practice.fixtures";
import { a11yTest } from "./a11y.fixtures";

export const test = mergeTests(clientTest, eventHubTest, protoCommerceTest, practiceTest, a11yTest);
export { expect };
