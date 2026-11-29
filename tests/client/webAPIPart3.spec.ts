import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { mockEmptyOrders, mockEmptyProducts } from "../../mocks/ecomMocks";
import { TAG } from "../../config/tags";

const client = testData.client;

// Empty states the real account can never show: the API is intercepted and its
// payload replaced (mocks/ecomMocks.ts). The page starts signed in from the
// setup-client session, so no token injection is needed.
//
// Each test arms waitForResponse BEFORE the action that triggers the request —
// arming it afterwards can miss a fast response.

test("My Orders shows the empty state when the API returns no orders", { tag: [TAG.regression, TAG.ui, TAG.mock] }, async ({
  page,
  ordersPage,
}) => {
  await mockEmptyOrders(page);
  await ordersPage.open();

  const ordersResponse = page.waitForResponse(`${client.apiBaseURL}/api/ecom/order/get-orders-for-customer/*`);
  await ordersPage.goToMyOrders();
  await ordersResponse;

  await expect(ordersPage.emptyMessage).toContainText("No Orders");
  await expect(ordersPage.orderIdCells).toHaveCount(0);
});

test("store shows no products when the API returns none", { tag: [TAG.regression, TAG.ui, TAG.mock] }, async ({
  page,
  dashboardPage,
}) => {
  await mockEmptyProducts(page);

  const productsResponse = page.waitForResponse(`${client.apiBaseURL}/api/ecom/product/get-all-products`);
  await dashboardPage.open();
  await productsResponse;

  await expect(dashboardPage.productTitles).toHaveCount(0);
});
