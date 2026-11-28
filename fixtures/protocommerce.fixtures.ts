//
// ProtoCommerce (loginpagePractise) fixtures — inject the login + products pages.
// Merged into the shared `test` in fixtures/index.ts.
//
import { test as base } from "@playwright/test";
import { LoginPage, ProductsPage } from "../pages/protocommerce";

type ProtoCommerceFixtures = {
  protoLoginPage: LoginPage;
  productsPage: ProductsPage;
};

export const protoCommerceTest = base.extend<ProtoCommerceFixtures>({
  protoLoginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },
});

