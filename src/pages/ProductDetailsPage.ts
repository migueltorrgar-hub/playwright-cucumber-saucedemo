import { Locator, Page } from 'playwright';

export class ProductDetailsPage {
  private readonly productDetails: Locator;
  private readonly productName: Locator;
  private readonly productDescription: Locator;
  private readonly productPrice: Locator;
  private readonly productImage: Locator;
  private readonly backToProductsButton: Locator;
  private readonly addToCartButton: Locator;

  constructor(page: Page) {
    this.productDetails = page.locator('.inventory_details_container');
    this.productName = this.productDetails.locator(
      '[data-test="inventory-item-name"]'
    );
    this.productDescription = this.productDetails.locator(
      '[data-test="inventory-item-desc"]'
    );
    this.productPrice = this.productDetails.locator(
      '[data-test="inventory-item-price"]'
    );
    this.productImage = this.productDetails.locator('.inventory_details_img');
    this.backToProductsButton = page.locator(
      '[data-test="back-to-products"]'
    );
    this.addToCartButton = page.locator('[data-test="add-to-cart"]');
  }

  async getProductName(): Promise<string> {
    await this.productName.waitFor({
      state: 'visible'
    });
    return await this.productName.innerText();
  }

  async getProductDescription(): Promise<string> {
    await this.productDescription.waitFor({
      state: 'visible'
    });
    return await this.productDescription.innerText();
  }

  async getProductPrice(): Promise<string> {
    await this.productPrice.waitFor({
      state: 'visible'
    });
    return await this.productPrice.innerText();
  }

  async verifyProductImage(productName: string): Promise<void> {
    await this.productImage.waitFor({
      state: 'visible'
    });

    const actualAltText = await this.productImage.getAttribute('alt');

    if (actualAltText !== productName) {
      throw new Error(
        `Expected product image alt text "${productName}" but received "${actualAltText}".`
      );
    }
  }

  async addProductToCart(): Promise<void> {
    await this.addToCartButton.click();
  }

  async returnToProducts(): Promise<void> {
    await this.backToProductsButton.click();
  }
}
