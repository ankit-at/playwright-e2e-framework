import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";
import { buildCard } from "../../test-data/factories";

const client = testData.client;

// The full purchase journey as ONE independent test. It replaces three near-
// identical serial chains (endtoend, stateInjection, webAPIPart2) whose steps
// depended on each other: one failure skipped the rest, and a retry re-ran the
// whole chain. Login comes from the setup-client project's saved session, so the
// test starts on the store already signed in. test.step keeps the phases
// readable in the report.
test("customer buys a product from the store", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  dashboardPage,
  cartPage,
  paymentPage,
  ordersPage,
  addOpenProductToCart,
}) => {
  test.setTimeout(90_000);

  await test.step("store lists the expected product first", async () => {
    await dashboardPage.open();
    await expect(dashboardPage.firstProductTitle()).toHaveText(client.productName, { timeout: 30_000 });
  });

  await test.step("add it to the cart", async () => {
    await dashboardPage.viewFirstProduct();
    await addOpenProductToCart();
    await dashboardPage.goToCart();
    // The account's cart can hold items from other tests/runs: look for ours.
    await expect(cartPage.cartProducts.filter({ hasText: client.productName }).first()).toBeVisible();
  });

  await test.step("pay with a card and coupon", async () => {
    await cartPage.checkout();
    await paymentPage.waitForCreditCardForm();
    await paymentPage.fillCardAndApplyCoupon(buildCard());
    await expect(paymentPage.couponAppliedMessage).toHaveText("* Coupon Applied");
    await expect(paymentPage.userNameLabel).toHaveText(client.credentials.email);
    await expect(paymentPage.userNameInput).toHaveValue(client.credentials.email);
  });

  const orderId = await test.step("place the order", async () => {
    await paymentPage.selectCountry(client.country);
    await paymentPage.placeOrder();
    await expect(paymentPage.confirmation).toHaveText(/thank.?you for the order/i);
    return paymentPage.getOrderId();
  });

  await test.step("order appears in My Orders", async () => {
    await ordersPage.goToMyOrders();
    await ordersPage.waitForRows();
    expect(await ordersPage.hasOrder(orderId)).toBeTruthy();
  });
});
