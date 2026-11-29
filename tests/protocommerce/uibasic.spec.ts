import { test, expect } from "../../fixtures";
import { LoginPage } from "../../pages/protocommerce";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";

const proto = testData.protocommerce;

test("Verify Invalid username and password", { tag: [TAG.smoke, TAG.ui] }, async ({ protoLoginPage }) => {
  await protoLoginPage.login(proto.invalid.username, proto.invalid.password);

  await expect(protoLoginPage.errorBanner).toHaveText(proto.invalid.errorMessage);
});

test("Verify valid username and password", { tag: [TAG.regression, TAG.ui] }, async ({ protoLoginPage, productsPage }) => {
  await protoLoginPage.login(proto.credentials.username, proto.credentials.password);

  await productsPage.firstProduct().click();
  await expect(productsPage.page).toHaveTitle(proto.dashboardTitle);
});

test("verify all products are displayed", { tag: [TAG.regression, TAG.ui] }, async ({ protoLoginPage, productsPage }, testInfo) => {
  await protoLoginPage.login(proto.credentials.username, proto.credentials.password);

  await productsPage.firstProduct().waitFor();
  const productNames = await productsPage.productNames();
  // The list goes into the report (products.json) rather than the console.
  await testInfo.attach("products.json", {
    body: JSON.stringify(productNames, null, 2),
    contentType: "application/json",
  });
  expect(productNames.length).toBeGreaterThan(0);
});

test("UI Basics Elements Handling", { tag: [TAG.regression, TAG.ui] }, async ({ protoLoginPage }) => {
  await protoLoginPage.open();
  await expect(protoLoginPage.page).toHaveTitle(/Rahul Shetty Academy/);

  await protoLoginPage.usernameInput.fill(proto.credentials.username);
  await protoLoginPage.passwordInput.fill(proto.credentials.password);

  // Dropdown
  await protoLoginPage.roleDropdown.selectOption("consult");
  await expect(protoLoginPage.roleDropdown).toHaveValue("consult");

  // Radio buttons
  await protoLoginPage.chooseUserRole(); // picks "user" and accepts its modal safely
  await expect(protoLoginPage.radioByValue("user")).toBeChecked();
  await expect(protoLoginPage.userRoleModal).toBeHidden();

  await protoLoginPage.radioByValue("admin").check();
  await expect(protoLoginPage.radioByValue("admin")).toBeChecked();

  // Checkbox — check, uncheck, then check again
  await protoLoginPage.termsCheckbox.check();
  await expect(protoLoginPage.termsCheckbox).toBeChecked();
  await protoLoginPage.termsCheckbox.uncheck();
  await expect(protoLoginPage.termsCheckbox).not.toBeChecked();
  await protoLoginPage.termsCheckbox.check();
  await expect(protoLoginPage.termsCheckbox).toBeChecked();

  await expect(protoLoginPage.documentsLink).toHaveAttribute("class", "blinkingText");
});

test("Child Window Handling", { tag: [TAG.regression, TAG.ui] }, async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const loginPage = new LoginPage(page);

  await loginPage.open();
  await expect(page).toHaveTitle(/Rahul Shetty Academy/);

  // Clicking the documents link opens a new tab — capture it via the 'page' event
  const [newPage] = await Promise.all([
    context.waitForEvent("page"),
    loginPage.documentsLink.click(),
  ]);

  await newPage.waitForLoadState();

  // Extract the email advertised on the child window, then reuse it on the main page
  const text = await newPage.locator("p.red").textContent();
  const email = text?.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0] ?? "";
  // Do not log the extracted email or the text containing it — sensitive.

  await page.bringToFront();

  await loginPage.usernameInput.fill(email);
  await expect(loginPage.usernameInput).toHaveValue(email);
});
