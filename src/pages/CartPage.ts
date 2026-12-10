import { Page, Locator } from 'playwright';

export class CartPage {

  private readonly page: Page;
  private readonly cartLink: Locator;
  private readonly cartProductNames: Locator;
  private readonly cartTitle: Locator;
  private readonly checkoutButton: Locator;
  private readonly cartBadge: Locator;

  constructor(page: Page) {

    this.page = page;

    this.cartLink = page.locator('.shopping_cart_link');

    this.cartProductNames = page.locator(
    '[data-test="inventory-item-name"]'
    );

    this.cartTitle = page.getByText('Your Cart', {
    exact: true
    });

    this.checkoutButton = page.locator('[data-test="checkout"]');

    this.cartBadge = page.locator('.shopping_cart_badge');

  }

  // Open shopping cart
async openCart(): Promise<void> {

  await this.cartLink.click();

  await this.cartTitle.waitFor({
    state: 'visible'
  });

}

 // Get all product names from the cart
async getCartProductNames(): Promise<string[]> {

  await this.cartTitle.waitFor({
    state: 'visible'
  });

  await this.cartProductNames.first().waitFor({
    state: 'visible'
  });

  return await this.cartProductNames.allTextContents();

}

// Remove a specific product from the cart
async removeProductFromCart(productName: string): Promise<void> {

  const product = this.page.locator('.cart_item').filter({
    has: this.page.locator('[data-test="inventory-item-name"]', {
      hasText: productName
    })
  });

  const removeButton = product.getByRole('button', {
    name: 'Remove'
  });

  await removeButton.click();

}

// Get number of items in the cart
async getCartItemCount(): Promise<number> {

  return await this.page.locator('.cart_item').count();

}

// Check whether the shopping cart badge is visible
async isCartBadgeVisible(): Promise<boolean> {

  return await this.cartBadge.isVisible();

}

// Proceed to checkout
async proceedToCheckout(): Promise<void> {

  await this.checkoutButton.click();

}

}