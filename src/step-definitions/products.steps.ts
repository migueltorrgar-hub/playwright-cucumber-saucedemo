import { When, Then, DataTable } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

import { CustomWorld } from '../support/world';
import { ProductsPage } from '../pages/ProductsPage';
import { CartPage } from '../pages/CartPage';

Then(
  'the products list should contain {int} products',
  async function (this: CustomWorld, expectedCount: number) {

    const productsPage = new ProductsPage(this.page);

    const productNames = await productsPage.getProductNames();

    expect(productNames).toHaveLength(expectedCount);

  }
);

Then(
  'the products list should include {string}',
  async function (this: CustomWorld, expectedProduct: string) {

    const productsPage = new ProductsPage(this.page);

    const productNames = await productsPage.getProductNames();

    expect(productNames).toContain(expectedProduct);

  }
);

Then(
  'the products list should include the following products',
  async function (this: CustomWorld, dataTable: DataTable) {

    const productsPage = new ProductsPage(this.page);

    const productNames = await productsPage.getProductNames();

    const expectedProducts = dataTable
      .raw()
      .map(([productName]) => productName);

    for (const expectedProduct of expectedProducts) {
      expect(productNames).toContain(expectedProduct);
    }

  }
);

Then(
  'the products list should display the following prices',
  async function (this: CustomWorld, dataTable: DataTable) {

    const productsPage = new ProductsPage(this.page);

    const actualPrices = await productsPage.getProductPrices();

    const expectedPrices = dataTable
      .raw()
      .map(([price]) => price);

    expect(actualPrices).toEqual(expectedPrices);

  }
);

Then(
  'the product {string} should have price {string}',
  async function (
    this: CustomWorld,
    productName: string,
    expectedPrice: string
  ) {

    const productsPage = new ProductsPage(this.page);

    const actualPrice = await productsPage.getProductPrice(productName);

    expect(actualPrice).toBe(expectedPrice);

  }
);

Then(
  'the following products should have these prices',
  async function (this: CustomWorld, dataTable: DataTable) {

    const productsPage = new ProductsPage(this.page);

    const expectedProducts = dataTable.raw();

    for (const [productName, expectedPrice] of expectedProducts) {

      const actualPrice = await productsPage.getProductPrice(productName);

      expect(actualPrice).toBe(expectedPrice);

    }

  }
);

When(
  'the user sorts products by price from low to high',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    await productsPage.sortByPriceLowToHigh();

  }
);

When(
  'the user sorts products by price from high to low',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    await productsPage.sortByPriceHighToLow();

  }
);

Then(
  'the products should be sorted by price from low to high',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    const actualPrices = await productsPage.getProductPrices();

    const numericPrices = actualPrices.map(price =>
      Number(price.replace('$', ''))
    );

    const sortedPrices = [...numericPrices].sort((a, b) => a - b);

    expect(numericPrices).toEqual(sortedPrices);

  }
);

Then(
  'the products should be sorted by price from high to low',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    const actualPrices = await productsPage.getProductPrices();

    const numericPrices = actualPrices.map(price =>
      Number(price.replace('$', ''))
    );

    const sortedPrices = [...numericPrices].sort((a, b) => b - a);

    expect(numericPrices).toEqual(sortedPrices);

  }
);

// Sort products by name: A to Z
When(
  'the user sorts products by name from A to Z',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    await productsPage.sortProductsByNameAtoZ();

  }
);

// Sort products by name: Z to A
When(
  'the user sorts products by name from Z to A',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    await productsPage.sortProductsByNameZtoA();

  }
);

Then(
  'the products should be sorted by name from A to Z',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    const actualNames = await productsPage.getProductNames();

    const sortedNames = [...actualNames].sort((a, b) =>
      a.localeCompare(b)
    );

    expect(actualNames).toEqual(sortedNames);

  }
);

Then(
  'the products should be sorted by name from Z to A',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.page);

    const actualNames = await productsPage.getProductNames();

    const sortedNames = [...actualNames].sort((a, b) =>
      b.localeCompare(a)
    );

    expect(actualNames).toEqual(sortedNames);

  }
);

When(
  'the user adds {string} to the cart',
  async function (this: CustomWorld, productName: string) {

    const productsPage = new ProductsPage(this.page);

    await productsPage.addProductToCart(productName);

  }
);

Then(
  'the shopping cart should contain {int} items',
  async function (this: CustomWorld, expectedCount: number) {

    const productsPage = new ProductsPage(this.page);

    const actualCount = await productsPage.getCartCount();

    expect(actualCount).toBe(expectedCount);

  }
);

When(
  'the user removes {string} from the cart',
  async function (this: CustomWorld, productName: string) {

    const productsPage = new ProductsPage(this.page);

    await productsPage.removeProductFromCart(productName);

  }
);

When(
  'the user opens the shopping cart',
  async function (this: CustomWorld) {

    const cartPage = new CartPage(this.page);

    await cartPage.openCart();

  }
);

Then(
  'the shopping cart should contain the following products',
  async function (this: CustomWorld, dataTable: DataTable) {

    const cartPage = new CartPage(this.page);

    const actualProducts = await cartPage.getCartProductNames();

    const expectedProducts = dataTable
      .raw()
      .map(([productName]) => productName);

    expect(actualProducts).toEqual(expectedProducts);

  }
);

When(
  'the user removes {string} from the shopping cart',
  async function (this: CustomWorld, productName: string) {

    const cartPage = new CartPage(this.page);

    await cartPage.removeProductFromCart(productName);

  }
);

Then(
  'the shopping cart should be empty',
  async function (this: CustomWorld) {

    const cartPage = new CartPage(this.page);

    const actualCount = await cartPage.getCartItemCount();

    expect(actualCount).toBe(0);

  }
);