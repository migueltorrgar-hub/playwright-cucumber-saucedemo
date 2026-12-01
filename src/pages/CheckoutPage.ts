import { Page, Locator } from 'playwright';

export class CheckoutPage {

  private readonly page: Page;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly postalCodeInput: Locator;
  private readonly continueButton: Locator;
  private readonly overviewTitle: Locator;
  private readonly overviewProductNames: Locator;
  private readonly subtotalLabel: Locator;
  private readonly taxLabel: Locator;
  private readonly totalLabel: Locator;
  private readonly finishButton: Locator;
  private readonly confirmationTitle: Locator;  
  private readonly errorMessage: Locator;
  private readonly checkoutInformationTitle: Locator;

  constructor(page: Page) {

    this.page = page;

    this.firstNameInput = page.locator('[data-test="firstName"]');

    this.lastNameInput = page.locator('[data-test="lastName"]');

    this.postalCodeInput = page.locator('[data-test="postalCode"]');

    this.continueButton = page.locator('[data-test="continue"]');

    this.overviewTitle = page.getByText('Checkout: Overview', {
    exact: true
    });

    this.overviewProductNames = page.locator(
    '[data-test="inventory-item-name"]'
    );

    this.subtotalLabel = page.locator('[data-test="subtotal-label"]');

    this.taxLabel = page.locator('[data-test="tax-label"]');

    this.totalLabel = page.locator('[data-test="total-label"]');

    this.finishButton = page.locator('[data-test="finish"]');

    this.confirmationTitle = page.locator(
    '[data-test="complete-header"]'
    );

    this.errorMessage = page.locator('[data-test="error"]');

    this.checkoutInformationTitle = page.getByText(
    'Checkout: Your Information',
    { exact: true }
  );

    }

  // Fill customer information
async fillCustomerInformation(
  firstName: string,
  lastName: string,
  postalCode: string
): Promise<void> {

  await this.firstNameInput.fill(firstName);

  await this.lastNameInput.fill(lastName);

  await this.postalCodeInput.fill(postalCode);

}

// Continue to checkout overview
async continueCheckout(): Promise<void> {

  await this.continueButton.click();

}

// Get checkout validation error message
async getCheckoutErrorMessage(): Promise<string> {

  await this.errorMessage.waitFor({
    state: 'visible'
  });

  return await this.errorMessage.innerText();

}

// Get checkout information page title
async getCheckoutInformationTitle(): Promise<string> {

  await this.checkoutInformationTitle.waitFor({
    state: 'visible'
  });

  return await this.checkoutInformationTitle.innerText();

}

// Get checkout overview title
async getOverviewTitle(): Promise<string> {

  await this.overviewTitle.waitFor({
    state: 'visible'
  });

  return await this.overviewTitle.innerText();

}

// Get product names from checkout overview
async getOverviewProductNames(): Promise<string[]> {

  await this.overviewTitle.waitFor({
    state: 'visible'
  });

  await this.overviewProductNames.first().waitFor({
    state: 'visible'
  });

  return await this.overviewProductNames.allTextContents();

}

// Get order subtotal
async getSubtotal(): Promise<number> {

  const subtotalText = await this.subtotalLabel.innerText();

  return Number(subtotalText.replace(/[^\d.]/g, ''));

}

// Get order tax
async getTax(): Promise<number> {

  const taxText = await this.taxLabel.innerText();

  return Number(taxText.replace(/[^\d.]/g, ''));

}

// Get order total
async getTotal(): Promise<number> {

  const totalText = await this.totalLabel.innerText();

  return Number(totalText.replace(/[^\d.]/g, ''));

}

// Finish checkout
async finishCheckout(): Promise<void> {

  await this.finishButton.click();

  await this.confirmationTitle.waitFor({
    state: 'visible'
  });

}

// Get order confirmation title
async getConfirmationTitle(): Promise<string> {

  await this.confirmationTitle.waitFor({
    state: 'visible'
  });

  return await this.confirmationTitle.innerText();

}

}