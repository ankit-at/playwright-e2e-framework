//
// RSA client e-commerce fixtures — inject the client page objects and the EcomApi
// service client. Specs import the merged `test` from fixtures/index.ts; the serial
// specs that manage their own context instantiate page objects from pages/client.
//
import { test as base } from "@playwright/test";
import { EcomApi } from "../api/ecomApi";
import { LoginPage, DashboardPage, CartPage, PaymentPage, OrdersPage } from "../pages/client";

type ClientFixtures = {
  clientLoginPage: LoginPage;
  dashboardPage: DashboardPage;
  cartPage: CartPage;
  paymentPage: PaymentPage;
  ordersPage: OrdersPage;
  ecomApi: EcomApi;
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
});

