import { Locator, Page } from '@playwright/test';

export interface CheckoutOverviewItem {
  productName: string;
  quantity: number;
  unitPrice: number;
}

export class CheckoutPage {
  private readonly page: Page;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly postalCodeInput: Locator;
  private readonly continueButton: Locator;
  private readonly cancelButton: Locator;
  private readonly overviewTitle: Locator;
  private readonly overviewProductNames: Locator;
  private readonly overviewProductQuantities: Locator;
  private readonly overviewProductPrices: Locator;
  private readonly paymentInformationValue: Locator;
  private readonly shippingInformationValue: Locator;
  private readonly subtotalLabel: Locator;
  private readonly taxLabel: Locator;
  private readonly totalLabel: Locator;
  private readonly finishButton: Locator;
  private readonly confirmationTitle: Locator;
  private readonly secondaryConfirmationMessage: Locator;
  private readonly completionIllustration: Locator;
  private readonly backHomeButton: Locator;
  private readonly errorMessage: Locator;
  private readonly checkoutInformationTitle: Locator;

  constructor(page: Page) {
    this.page = page;
    this.firstNameInput = page.locator('[data-test="firstName"]');
    this.lastNameInput = page.locator('[data-test="lastName"]');
    this.postalCodeInput = page.locator('[data-test="postalCode"]');
    this.continueButton = page.locator('[data-test="continue"]');
    this.cancelButton = page.locator('[data-test="cancel"]');
    this.overviewTitle = page.getByText('Checkout: Overview', {
      exact: true
    });
    this.overviewProductNames = page.locator(
      '[data-test="inventory-item-name"]'
    );
    this.overviewProductQuantities = page.locator('[data-test="item-quantity"]');
    this.overviewProductPrices = page.locator(
      '[data-test="inventory-item-price"]'
    );
    this.paymentInformationValue = page.locator(
      '[data-test="payment-info-value"]'
    );
    this.shippingInformationValue = page.locator(
      '[data-test="shipping-info-value"]'
    );
    this.subtotalLabel = page.locator('[data-test="subtotal-label"]');
    this.taxLabel = page.locator('[data-test="tax-label"]');
    this.totalLabel = page.locator('[data-test="total-label"]');
    this.finishButton = page.locator('[data-test="finish"]');
    this.confirmationTitle = page.locator('[data-test="complete-header"]');
    this.secondaryConfirmationMessage = page.locator(
      '[data-test="complete-text"]'
    );
    this.completionIllustration = page.locator(
      '[data-test="pony-express"]'
    );
    this.backHomeButton = page.locator('[data-test="back-to-products"]');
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

  // Cancel checkout information
  async cancelCheckoutInformation(): Promise<void> {
    await this.cancelButton.click();
  }

  // Cancel checkout overview
  async cancelCheckoutOverview(): Promise<void> {
    await this.cancelButton.click();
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

  // Get product names, quantities, and prices from checkout overview
  async getOverviewItems(): Promise<CheckoutOverviewItem[]> {
    await this.overviewTitle.waitFor({
      state: 'visible'
    });
    await this.overviewProductNames.first().waitFor({
      state: 'visible'
    });

    const [productNames, quantities, prices] = await Promise.all([
      this.overviewProductNames.allTextContents(),
      this.overviewProductQuantities.allTextContents(),
      this.overviewProductPrices.allTextContents()
    ]);

    if (
      productNames.length !== quantities.length ||
      productNames.length !== prices.length
    ) {
      throw new Error('Checkout overview item details did not match.');
    }

    return productNames.map((productName, index) => {
      const quantityText = quantities[index];
      const priceText = prices[index];

      if (quantityText === undefined || priceText === undefined) {
        throw new Error('Checkout overview item details were incomplete.');
      }

      const quantity = Number(quantityText);

      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error(
          `Checkout overview quantity "${quantityText}" is invalid.`
        );
      }

      return {
        productName: productName.trim(),
        quantity,
        unitPrice: this.parseAmount(priceText)
      };
    });
  }

  // Get payment information
  async getPaymentInformation(): Promise<string> {
    await this.paymentInformationValue.waitFor({
      state: 'visible'
    });
    return await this.paymentInformationValue.innerText();
  }

  // Get shipping information
  async getShippingInformation(): Promise<string> {
    await this.shippingInformationValue.waitFor({
      state: 'visible'
    });
    return await this.shippingInformationValue.innerText();
  }

  // Get order subtotal
  async getSubtotal(): Promise<number> {
    await this.subtotalLabel.waitFor({
      state: 'visible'
    });
    const subtotalText = await this.subtotalLabel.innerText();
    return this.parseAmount(subtotalText);
  }

  // Get order tax
  async getTax(): Promise<number> {
    await this.taxLabel.waitFor({
      state: 'visible'
    });
    const taxText = await this.taxLabel.innerText();
    return this.parseAmount(taxText);
  }

  // Get order total
  async getTotal(): Promise<number> {
    await this.totalLabel.waitFor({
      state: 'visible'
    });
    const totalText = await this.totalLabel.innerText();
    return this.parseAmount(totalText);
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

  // Get secondary order confirmation message
  async getSecondaryConfirmationMessage(): Promise<string> {
    await this.secondaryConfirmationMessage.waitFor({
      state: 'visible'
    });
    return await this.secondaryConfirmationMessage.innerText();
  }

  // Get the order completion illustration locator
  getCompletionIllustrationLocator(): Locator {
    return this.completionIllustration;
  }

  // Return to the Products page
  async clickBackHome(): Promise<void> {
    await this.backHomeButton.click();
  }

  private parseAmount(text: string): number {
    const amountMatch = text.trim().match(
      /^(?:[^:]+:\s*)?\$?(-?\d+(?:\.\d{1,2})?)$/
    );

    if (!amountMatch || amountMatch[1] === undefined) {
      throw new Error(`Could not parse displayed monetary amount "${text}".`);
    }

    const amount = Number(amountMatch[1]);

    if (!Number.isFinite(amount)) {
      throw new Error(`Displayed monetary amount "${text}" is not finite.`);
    }

    if (amountMatch[1].startsWith('-')) {
      throw new Error(`Displayed monetary amount "${text}" cannot be negative.`);
    }

    return amount;
  }
}
