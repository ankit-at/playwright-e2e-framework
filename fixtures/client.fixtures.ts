//
// RSA client e-commerce fixtures — inject the client page objects and the EcomApi
// service client. Specs import the merged `test` from fixtures/index.ts.
//
import { test as base, expect } from "@playwright/test";
import { EcomApi } from "../api/ecomApi";
import { LoginPage, DashboardPage, CartPage, PaymentPage, OrdersPage } from "../pages/client";

type ClientFixtures = {
  clientLoginPage: LoginPage;
  dashboardPage: DashboardPage;
  cartPage: CartPage;
  paymentPage: PaymentPage;
  ordersPage: OrdersPage;
  ecomApi: EcomApi;
  /** Add the open product to the cart until the cart badge shows it (see below). */
  addOpenProductToCart: () => Promise<void>;
};

export const clientTest = base.extend<ClientFixtures>({
  clientLoginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },
  ordersPage: async ({ page }, use) => {
    await use(new OrdersPage(page));
  },
  ecomApi: async ({ request }, use) => {
    await use(new EcomApi(request));
  },
  // The demo shop sometimes neither toasts nor persists the first add after
  // landing on the detail page, so a single click isn't reliable. expect().toPass()
  // re-runs the whole block (click + both checks) until it passes, replacing the
  // hand-written 5-attempt loop with waitForTimeout() that used to live in the
  // page object (which also had to be handed `expect`).
  addOpenProductToCart: async ({ dashboardPage }, use) => {
    await use(async () => {
      await expect(async () => {
        await dashboardPage.addToCart();
        await expect(dashboardPage.toastContainer).toContainText("Product Added To Cart", { timeout: 7_000 });
        await expect(dashboardPage.cartBadge).toHaveText(/\d+/, { timeout: 4_000 });
      }).toPass({ intervals: [500, 1_000], timeout: 60_000 });
    });
  },
});

