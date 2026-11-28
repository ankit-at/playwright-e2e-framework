import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";

const client = testData.client;

test("Verify invalid login", { tag: [TAG.smoke, TAG.ui] }, async ({ clientLoginPage }) => {
  await clientLoginPage.login(client.invalid.email, client.invalid.password);

  await expect(clientLoginPage.toastMessage).toContainText(client.invalid.errorMessage);
});

test("Verify valid login and verify first product", { tag: [TAG.regression, TAG.ui] }, async ({
  clientLoginPage,
  dashboardPage,
  cartPage,
}) => {
  await clientLoginPage.login(client.credentials.email, client.credentials.password);

  await dashboardPage.firstProductTitle().waitFor();
  console.log(await dashboardPage.firstProductTitle().textContent());

  await dashboardPage.viewFirstProduct();
  await dashboardPage.addToCartUntilCounted(expect);

  await dashboardPage.goToCart();
  await expect(cartPage.cartProducts.first()).toBeVisible();
  console.log(await dashboardPage.cartBadge.textContent());
});
