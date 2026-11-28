import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";

const client = testData.client;

test("Place order through the API", { tag: [TAG.smoke, TAG.api] }, async ({ ecomApi }) => {
  const { token, customerId } = await ecomApi.login();

  // Look up the product id by name, place an order, then confirm it is listed.
  const productId = await ecomApi.findProductId(token, client.productName);
  expect(productId, `Product not found: ${client.productName}`).toBeTruthy();

  const orderID = await ecomApi.createOrder(token, { country: client.country, productId: productId! });

  const orders = await ecomApi.getOrdersForCustomer(token, customerId);
  const matchedOrder = orders.find((o) => o._id === orderID);
  expect(matchedOrder, `Order ${orderID} not in the customer's orders`).toBeTruthy();
  expect(matchedOrder!.productName).toBe(client.productName);
});
