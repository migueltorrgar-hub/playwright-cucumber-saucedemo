import { Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { ProductsPage } from '../pages/ProductsPage';
import { CustomWorld } from '../support/world';

When(
  'the user opens the product details for {string}',
  async function (this: CustomWorld, productName: string) {
    const productsPage = new ProductsPage(this.requirePage());

    await productsPage.openProductDetails(productName);
  }
);

Then(
  'the product details should show name {string}, description {string}, and price {string}',
  async function (
    this: CustomWorld,
    expectedName: string,
    expectedDescription: string,
    expectedPrice: string
  ) {
    const productDetailsPage = new ProductDetailsPage(this.requirePage());

    expect(await productDetailsPage.getProductName()).toBe(expectedName);
    expect(await productDetailsPage.getProductDescription()).toBe(
      expectedDescription
    );
    expect(await productDetailsPage.getProductPrice()).toBe(expectedPrice);
  }
);

Then(
  'the product image for {string} should be visible with matching alt text',
  async function (this: CustomWorld, productName: string) {
    const productDetailsPage = new ProductDetailsPage(this.requirePage());

    await productDetailsPage.verifyProductImage(productName);
  }
);

When(
  'the user adds the product to the cart from its details page',
  async function (this: CustomWorld) {
    const productDetailsPage = new ProductDetailsPage(this.requirePage());

    await productDetailsPage.addProductToCart();
  }
);

When(
  'the user returns to the products listing from product details',
  async function (this: CustomWorld) {
    const productDetailsPage = new ProductDetailsPage(this.requirePage());

    await productDetailsPage.returnToProducts();
  }
);
