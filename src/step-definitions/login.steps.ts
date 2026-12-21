
import { Given, When, Then } from '@cucumber/cucumber';

import { expect } from 'playwright/test';
import { CustomWorld } from '../support/world';
import { LoginPage } from '../pages/LoginPage';
import { ProductsPage } from '../pages/ProductsPage';
import { getUiTestConfig } from '../config/test-config';

let loginPage: LoginPage;

// Given: Navigate to login page
Given('the user is on the login page', async function (this: CustomWorld) {

  loginPage = new LoginPage(this.requirePage());

  await loginPage.navigate();

});

// When: Login with credentials
When(
  'the user logs in with username {string} and password {string}',
  async function (this: CustomWorld, username: string, password: string) {

    await loginPage.login(username, password);

  }
);

When('the user logs out', async function (this: CustomWorld) {

  const productsPage = new ProductsPage(this.requirePage());

  await productsPage.logout();

});

When('the user navigates directly to the inventory page', async function (
  this: CustomWorld
) {

  const inventoryUrl = new URL(
    '/inventory.html',
    getUiTestConfig().baseUrl
  ).toString();

  await this.requirePage().goto(inventoryUrl);

});

// Then: Verify products page
Then('the products page should be displayed', async function (this: CustomWorld) {

  const productsPage = new ProductsPage(this.requirePage());

  await expect(this.requirePage()).toHaveURL(/inventory.html/);

  const pageTitle = await productsPage.getPageTitle();

  expect(pageTitle).toBe('Products');

});

// Then: Verify error message
Then(
  'the error message should contain {string}',
  async function (this: CustomWorld, expectedMessage: string) {

    const errorMessage = await loginPage.getErrorMessage();

    expect(errorMessage).toContain(expectedMessage);

  }
);

Then('the user should remain on the login page', async function (this: CustomWorld) {

  await expect(this.requirePage()).toHaveURL(getUiTestConfig().baseUrl);

});

Then('the login form should be visible', async function (this: CustomWorld) {

  expect(await loginPage.isLoginFormVisible()).toBe(true);

});
