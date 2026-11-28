import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";

const client = testData.client;

// IDOR check, previously the last link of the webAPIPart2 serial chain (it only
// ran if a UI purchase succeeded first). Now independent: the order it needs is
// seeded through the API, and the test only exercises the authorization check.
test("viewing an order id that is not yours is denied", { tag: [TAG.regression, TAG.ui, TAG.api, TAG.security] }, async ({
  page,
  ecomApi,
  ordersPage,
}) => {
  await ecomApi.seedOrder(); // guarantees My Orders has a row with a View button

  await ordersPage.open();
  await ordersPage.goToMyOrders();
  await ordersPage.waitForRows();

  // Rewrite the order-details request to an id this user does not own — the
  // server must refuse it.
  await page.route(`${client.apiBaseURL}/api/ecom/order/get-orders-details?id=*`, (route) =>
    route.continue({ url: `${client.apiBaseURL}/api/ecom/order/get-orders-details?id=abc` }),
  );
  await ordersPage.viewOrderButton.click();

  await expect(ordersPage.notAuthorizedMessage).toHaveText("You are not authorize to view this order");
});
