import type { Locator } from "@playwright/test";
import { ClientPage } from "./client.page";

/**
 * DashboardPage — the product store: the card grid, the product-detail view
 * reached via the eye icon, and add-to-cart.
 */
export class DashboardPage extends ClientPage {
  readonly productTitles = this.page.locator("div.card-body h5");
  readonly viewProductIcon = this.page.locator("i.fa.fa-eye");
  // Product-detail markers / controls
  readonly productDetail = this.page.locator("div.col-lg-6.rtl-text");
  readonly addToCartButton = this.page.locator("button.btn.btn-primary");

  /** The first product's title. */
  firstProductTitle(): Locator {
    return this.productTitles.first();
  }

  /** Open the first product's detail view and wait for it to render. */
  async viewFirstProduct(): Promise<void> {
    await this.actions.click(this.viewProductIcon.first());
    await this.actions.waitFor(this.productDetail);
  }

  /** Click "Add To Cart" on the open product's detail view. */
  async addToCart(): Promise<void> {
    await this.actions.click(this.addToCartButton);
  }
}
