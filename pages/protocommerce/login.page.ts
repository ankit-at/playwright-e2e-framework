import type { Locator } from "@playwright/test";
import { ProtoCommercePage } from "./protocommerce.page";

/**
 * LoginPage — the ProtoCommerce login form, which also hosts the practice
 * widgets (role dropdown, radio buttons, terms checkbox) and the documents link
 * that opens a child window.
 */
export class LoginPage extends ProtoCommercePage {
  readonly usernameInput = this.page.locator("#username");
  readonly passwordInput = this.page.locator("#password");
  readonly signInButton = this.page.locator("#signInBtn");
  // Error banner is toggled visible via inline style="display: block".
  readonly errorBanner = this.page.locator("[style*='block']");
  readonly roleDropdown = this.page.locator("select.form-control");
  readonly okayButton = this.page.locator("#okayBtn");
  // "Limited functionality" Bootstrap modal shown when the "user" role is picked.
  readonly userRoleModal = this.page.locator("#myModal");
  readonly termsCheckbox = this.page.locator("#terms");
  // Blinking "Free Access to InterviewQues..." link — opens a child window.
  readonly documentsLink = this.page.locator("div.float-right a").first();

  async open(): Promise<void> {
    await this.actions.goto(this.path);
  }

  /** A role radio button by its value, e.g. "user" / "admin". */
  radioByValue(value: string): Locator {
    return this.page.locator(`input[value="${value}"]`);
  }

  /**
   * Pick the "user" role and accept the warning modal it opens.
   *
   * The page uses Bootstrap 4.1.1, whose modal.hide() silently does nothing while
   * the show animation is still running (`if (this._isTransitioning) return`).
   * An "Okay" click that lands mid-animation is therefore lost and the modal stays
   * open — which on a busy CI runner blocked the next click for 30s. So wait for
   * Bootstrap's public `shown.bs.modal` event (animation finished) before clicking,
   * then wait for the modal to close.
   */
  async chooseUserRole(): Promise<void> {
    // Subscribe before the click so the event can't be missed. Use window.jQuery
    // (what Bootstrap itself uses): on this page `$` is not jQuery.
    const shown = this.page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          type JQ = (s: string) => { one: (e: string, f: () => void) => void };
          const jQuery = (window as unknown as { jQuery: JQ }).jQuery;
          jQuery("#myModal").one("shown.bs.modal", () => resolve());
        }),
    );
    await this.actions.check(this.radioByValue("user"));
    await shown;
    await this.actions.click(this.okayButton);
    await this.actions.waitFor(this.userRoleModal, { state: "hidden" });
  }

  /** Fill credentials and submit. Navigation/landing assertions stay in the spec. */
  async login(username: string, password: string): Promise<void> {
    await this.open();
    await this.actions.fill(this.usernameInput, username);
    await this.actions.fill(this.passwordInput, password);
    await this.actions.click(this.signInButton);
  }
}
