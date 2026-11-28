import type { Download, Locator } from "@playwright/test";
import { BasePage } from "../base.page";

/**
 * UploadDownloadPage — the upload/download practice page: download an Excel file,
 * re-upload an edited copy, and read back the rendered table.
 */
export class UploadDownloadPage extends BasePage {
  /** Path on the practice-sites host (the project's baseURL). */
  readonly path = "/upload-download-test/index.html";
  readonly downloadButton = this.page.getByRole("button", { name: "Download" });
  readonly fileInput = this.page.locator("#fileinput");

  async open(): Promise<void> {
    await this.actions.goto(this.path);
  }

  /** Click Download and return the captured Download (listener armed first). */
  async download(): Promise<Download> {
    return this.actions.download(this.downloadButton);
  }

  /** Upload a file through the file input. */
  async upload(filePath: string): Promise<void> {
    await this.actions.setInputFiles(this.fileInput, filePath);
  }

  /** The rendered table row containing `text`. */
  rowContaining(text: string): Locator {
    return this.page.getByRole("row").filter({ has: this.page.getByText(text) });
  }
}
