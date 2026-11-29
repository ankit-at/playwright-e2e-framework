import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";

// AutomationPractice: show/hide, dialogs, mouse hover and iframe. Previously one
// test titled "should have correct title" whose dialog checks ran inside event
// handlers (a failed expect there doesn't reliably fail the test) and whose
// navigation check read a flag right after the click (a race).
test.describe("AutomationPractice interactions", { tag: [TAG.regression, TAG.ui] }, () => {
  test.beforeEach(async ({ automationPracticePage }) => {
    await automationPracticePage.open();
  });

  test("show/hide hides the text box", async ({ automationPracticePage: practice }) => {
    await expect(practice.displayedText).toBeVisible();
    await practice.hideTextboxButton.click();
    await expect(practice.displayedText).toBeHidden();
  });

  test("confirm and alert dialogs show the expected messages", async ({ page, automationPracticePage: practice }) => {
    // Wait for the dialog as a value, assert on it in the test body, then answer it.
    // The click only finishes once the dialog is handled, so it is awaited last.
    const confirmDialog = page.waitForEvent("dialog");
    const confirmClick = practice.confirmButton.click();
    const confirm = await confirmDialog;
    expect(confirm.type()).toBe("confirm");
    expect(confirm.message()).toContain("Are you sure");
    await confirm.dismiss();
    await confirmClick;

    const alertDialog = page.waitForEvent("dialog");
    const alertClick = practice.alertButton.click();
    const alert = await alertDialog;
    expect(alert.type()).toBe("alert");
    expect(alert.message()).toContain("share this practice page");
    await alert.accept();
    await alertClick;
  });

  test("mouse-hover menu links work", async ({ page, automationPracticePage: practice }) => {
    await practice.clickMouseHoverLink("Top");

    await practice.mouseHover.hover();
    await practice.mouseHoverContent.waitFor();
    // Arm the listener and click together, so the navigation can't be missed.
    await Promise.all([
      page.waitForEvent("framenavigated"),
      // The menu is CSS-hover driven and can report "not visible" mid-hover;
      // force skips that actionability check for this one revealed link.
      // eslint-disable-next-line playwright/no-force-option
      practice.mouseHoverContent.locator("a", { hasText: "Reload" }).click({ force: true }),
    ]);
    // "Reload" reloads the same page.
    await expect(page).toHaveURL(/\/AutomationPractice\/$/);
  });

  test("iframe content can be navigated", async ({ automationPracticePage: practice }) => {
    const frame = practice.coursesFrame();
    await frame.locator("a:visible", { hasText: "All Access Plan" }).click();
    await expect(frame.locator(".text h2").first()).toHaveText(/\S/);
  });
});
