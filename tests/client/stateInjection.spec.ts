import { test, expect } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import testData from "../../config/testData";
import { LoginPage, DashboardPage, CartPage, PaymentPage, OrdersPage } from "../../pages/client";
import { TAG } from "../../config/tags";
import { buildCard } from "../../test-data/factories";

const client = testData.client;

let page: Page;
let context: BrowserContext;
let page1: Page;
let newWebContext: BrowserContext;

let dashboard: DashboardPage;
let cart: CartPage;
let payment: PaymentPage;
let orders: OrdersPage;

test.describe("API Testing Part2", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ browser }, testInfo) => {
    // First context: log in via UI and persist the session.
    context = await browser.newContext();
    page = await context.newPage();
    await new LoginPage(page).login(client.credentials.email, client.credentials.password);
    await page.waitForLoadState("networkidle");
    // Per-test output path: two specs used to share ./state.json at the repo root,
    // so parallel workers could overwrite each other's session file.
    const statePath = testInfo.outputPath("state.json");
    await context.storageState({ path: statePath });

    // Second context: start from the injected session (already authenticated).
    newWebContext = await browser.newContext({ storageState: statePath });
    page1 = await newWebContext.newPage();

    dashboard = new DashboardPage(page1);
    cart = new CartPage(page1);
    payment = new PaymentPage(page1);
    orders = new OrdersPage(page1);

    await dashboard.open();
    await page1.waitForLoadState("networkidle");
    // networkidle resolves before Angular renders the product list — wait explicitly
    await dashboard.firstProductTitle().waitFor({ timeout: 30000 });
  });

  test.afterAll(async () => {
    await newWebContext.close();
    await context.close();
  });

  test("Verify product name", async () => {
    await expect(dashboard.firstProductTitle()).toHaveText(client.productName);
  });

  test("Add product to cart", async () => {
    await dashboard.viewFirstProduct();
    await dashboard.addToCartUntilCounted(expect);
    await dashboard.goToCart();
    await cart.cartProducts.first().waitFor();
  });

  test("Verify product in cart", async () => {
    await expect(cart.cartProducts).toContainText(client.productName);
  });

  test("Verify credit card details and place order", async () => {
    await cart.checkout();
    await payment.waitForCreditCardForm();
    await payment.fillCardAndApplyCoupon(buildCard());

    await expect(payment.couponAppliedMessage).toHaveText("* Coupon Applied");
    await expect(payment.userNameLabel).toHaveText(client.credentials.email);

    const email = await payment.userNameInput.inputValue();
    expect(email).toBe(client.credentials.email);
  });

  test("Place order", async () => {
    await payment.selectCountry("India");
    await payment.placeOrder();

    await expect(payment.confirmation).toContainText("Thankyou");

    const orderId = await payment.getOrderId();
    console.log("Order ID:", orderId);

    await dashboard.goToMyOrders();
    await orders.waitForRows();
    expect(await orders.hasOrder(orderId)).toBeTruthy();
  });
});
