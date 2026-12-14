import { When, Then, DataTable } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

import { CustomWorld } from '../support/world';
import { ProductsPage } from '../pages/ProductsPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { CheckoutDataFactory } from '../test-data/checkout.factory';

Then(
  'the products list should contain {int} products',
  async function (this: CustomWorld, expectedCount: number) {

    const productsPage = new ProductsPage(this.requirePage());

    const productNames = await productsPage.getProductNames();

    expect(productNames).toHaveLength(expectedCount);

  }
);

Then(
  'the products list should include {string}',
  async function (this: CustomWorld, expectedProduct: string) {

    const productsPage = new ProductsPage(this.requirePage());

    const productNames = await productsPage.getProductNames();

    expect(productNames).toContain(expectedProduct);

  }
);

Then(
  'the products list should include the following products',
  async function (this: CustomWorld, dataTable: DataTable) {

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

    const actualPrice = await productsPage.getProductPrice(productName);

    expect(actualPrice).toBe(expectedPrice);

  }
);

Then(
  'the following products should have these prices',
  async function (this: CustomWorld, dataTable: DataTable) {

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.sortByPriceLowToHigh();

  }
);

When(
  'the user sorts products by price from high to low',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.sortByPriceHighToLow();

  }
);

Then(
  'the products should be sorted by price from low to high',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.sortProductsByNameAtoZ();

  }
);

// Sort products by name: Z to A
When(
  'the user sorts products by name from Z to A',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.sortProductsByNameZtoA();

  }
);

Then(
  'the products should be sorted by name from A to Z',
  async function (this: CustomWorld) {

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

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

    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.addProductToCart(productName);

  }
);

Then(
  'the shopping cart should contain {int} items',
  async function (this: CustomWorld, expectedCount: number) {

    const productsPage = new ProductsPage(this.requirePage());

    const actualCount = await productsPage.getCartCount();

    expect(actualCount).toBe(expectedCount);

  }
);

Then(
  'the product {string} should show {string} as its cart action',
  async function (
    this: CustomWorld,
    productName: string,
    expectedAction: string
  ) {

    const productsPage = new ProductsPage(this.requirePage());

    const actualAction = await productsPage.getProductCartAction(productName);

    expect(actualAction).toBe(expectedAction);

  }
);

When(
  'the user removes {string} from the cart',
  async function (this: CustomWorld, productName: string) {

    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.removeProductFromCart(productName);

  }
);

Then(
  'the shopping cart counter should be hidden',
  async function (this: CustomWorld) {

    const cartPage = new CartPage(this.requirePage());

    await expect.poll(
      () => cartPage.isCartBadgeVisible()
    ).toBe(false);

  }
);

When(
  'the user opens the shopping cart',
  async function (this: CustomWorld) {

    const cartPage = new CartPage(this.requirePage());

    await cartPage.openCart();

  }
);

Then(
  'the shopping cart should contain the following products',
  async function (this: CustomWorld, dataTable: DataTable) {

    const cartPage = new CartPage(this.requirePage());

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

    const cartPage = new CartPage(this.requirePage());

    await cartPage.removeProductFromCart(productName);

  }
);

Then(
  'the shopping cart should be empty',
  async function (this: CustomWorld) {

    const cartPage = new CartPage(this.requirePage());

    const actualCount = await cartPage.getCartItemCount();

    expect(actualCount).toBe(0);

  }
);

When(
  'the user proceeds to checkout',
  async function (this: CustomWorld) {

    const cartPage = new CartPage(this.requirePage());

    await cartPage.proceedToCheckout();

  }
);

When(
  'the user enters valid customer information',
  async function (this: CustomWorld) {

    const checkoutPage = new CheckoutPage(this.requirePage());
    const checkoutData = CheckoutDataFactory.create();

    await checkoutPage.fillCustomerInformation(
      checkoutData.firstName,
      checkoutData.lastName,
      checkoutData.postalCode
    );

  }
);

When(
  'the user enters customer information with first name {string}, last name {string}, and postal code {string}',
  async function (
    this: CustomWorld,
    firstName: string,
    lastName: string,
    postalCode: string
  ) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    await checkoutPage.fillCustomerInformation(
      firstName,
      lastName,
      postalCode
    );

  }
);

When(
  'the user continues to the order overview',
  async function (this: CustomWorld) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    await checkoutPage.continueCheckout();

  }
);

Then(
  'the checkout overview should be displayed',
  async function (this: CustomWorld) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualTitle = await checkoutPage.getOverviewTitle();

    expect(actualTitle).toBe('Checkout: Overview');

  }
);

Then(
  'the checkout should contain the following products',
  async function (this: CustomWorld, dataTable: DataTable) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualProducts = await checkoutPage.getOverviewProductNames();

    const expectedProducts = dataTable
      .raw()
      .map(([productName]) => productName);

    expect(actualProducts).toEqual(expectedProducts);

  }
);

Then(
  'the order subtotal should be {float}',
  async function (this: CustomWorld, expectedSubtotal: number) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualSubtotal = await checkoutPage.getSubtotal();

    expect(actualSubtotal).toBe(expectedSubtotal);

  }
);

Then(
  'the order tax should be {float}',
  async function (this: CustomWorld, expectedTax: number) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualTax = await checkoutPage.getTax();

    expect(actualTax).toBe(expectedTax);

  }
);

Then(
  'the order total should be {float}',
  async function (this: CustomWorld, expectedTotal: number) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualTotal = await checkoutPage.getTotal();

    expect(actualTotal).toBe(expectedTotal);

  }
);

When(
  'the user finishes the checkout',
  async function (this: CustomWorld) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    await checkoutPage.finishCheckout();

  }
);

Then(
  'the order confirmation message should be displayed',
  async function (this: CustomWorld) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualTitle = await checkoutPage.getConfirmationTitle();

    expect(actualTitle).toBe('Thank you for your order!');

  }
);

Then(
  'the checkout error message should be {string}',
  async function (this: CustomWorld, expectedMessage: string) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualMessage = await checkoutPage.getCheckoutErrorMessage();

    expect(actualMessage).toBe(expectedMessage);

  }
);

Then(
  'the user should remain on the checkout information page',
  async function (this: CustomWorld) {

    const checkoutPage = new CheckoutPage(this.requirePage());

    const actualTitle = await checkoutPage.getCheckoutInformationTitle();

    expect(actualTitle).toBe('Checkout: Your Information');

  }
);

