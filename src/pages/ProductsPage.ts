import { Page, Locator } from 'playwright';

export class ProductsPage {

  private readonly pageTitle: Locator;
  private readonly productNames: Locator;
  private readonly productPrices: Locator;
  private readonly page: Page;
  private readonly sortDropdown: Locator;
  private readonly cartBadge: Locator;
  private readonly menuButton: Locator;
  private readonly logoutLink: Locator;

  constructor(page: Page) {

    this.pageTitle = page.getByText('Products', {
      exact: true
    });

    this.productNames = page.locator('.inventory_item_name');

    this.productPrices = page.locator('.inventory_item_price');

    this.page = page;

    this.sortDropdown = page.locator('[data-test="product-sort-container"]');

    this.cartBadge = page.locator('.shopping_cart_badge');

    this.menuButton = page.locator('#react-burger-menu-btn');

    this.logoutLink = page.locator('[data-test="logout-sidebar-link"]');

  }

  // Get products page title
  async getPageTitle(): Promise<string> {
    return await this.pageTitle.innerText();
  }

  // Get all product names
  async getProductNames(): Promise<string[]> {

  await this.productNames.first().waitFor({
    state: 'visible'
  });

  return await this.productNames.allTextContents();

}

// Get all product prices
async getProductPrices(): Promise<string[]> {

  await this.productPrices.first().waitFor({
    state: 'visible'
  });

  return await this.productPrices.allTextContents();

}

// Get price of a specific product
async getProductPrice(productName: string): Promise<string> {


  const product = this.page.locator('.inventory_item').filter({
    has: this.page.locator('.inventory_item_name', {
      hasText: productName
    })
  });

  const price = product.locator('.inventory_item_price');

  await price.waitFor({
    state: 'visible'
  });

  return await price.innerText();

}

// Sort products by price: low to high
async sortByPriceLowToHigh(): Promise<void> {

  await this.sortDropdown.selectOption('lohi');

}

// Sort products by price: high to low
async sortByPriceHighToLow(): Promise<void> {

  await this.sortDropdown.selectOption('hilo');

}

// Sort products by name: A to Z
async sortProductsByNameAtoZ(): Promise<void> {

  await this.sortDropdown.selectOption('az');

}

// Sort products by name: Z to A
async sortProductsByNameZtoA(): Promise<void> {

  await this.sortDropdown.selectOption('za');

}

// Add a specific product to the cart
async addProductToCart(productName: string): Promise<void> {

  const product = this.page.locator('.inventory_item').filter({
    has: this.page.locator('.inventory_item_name', {
      hasText: productName
    })
  });

  const addButton = product.getByRole('button', {
    name: 'Add to cart'
  });

  await addButton.click();

}

// Open the details page for a specific product
async openProductDetails(productName: string): Promise<void> {

  const product = this.page.locator('.inventory_item').filter({
    has: this.page.locator('.inventory_item_name', {
      hasText: productName
    })
  });

  await product.locator('[data-test$="-title-link"]').click();

}

// Remove a specific product from the cart
async removeProductFromCart(productName: string): Promise<void> {

  const product = this.page.locator('.inventory_item').filter({
    has: this.page.locator('.inventory_item_name', {
      hasText: productName
    })
  });

  const removeButton = product.getByRole('button', {
    name: 'Remove'
  });

  await removeButton.click();

}

// Get the cart action shown for a specific product
async getProductCartAction(productName: string): Promise<string> {

  const product = this.page.locator('.inventory_item').filter({
    has: this.page.locator('.inventory_item_name', {
      hasText: productName
    })
  });

  const cartAction = product.getByRole('button', {
    name: /^(Add to cart|Remove)$/
  });

  await cartAction.waitFor({
    state: 'visible'
  });

  return await cartAction.innerText();

}

// Get shopping cart item count
async getCartCount(): Promise<number> {

  const badgeCount = await this.cartBadge.count();

  if (badgeCount === 0) {
    return 0;
  }

  const count = await this.cartBadge.innerText();

  return Number(count);

}

// Log out through the navigation menu
async logout(): Promise<void> {

  await this.menuButton.click();

  await this.logoutLink.waitFor({
    state: 'visible'
  });

  await this.logoutLink.click();

}

}
