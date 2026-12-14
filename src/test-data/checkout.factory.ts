export interface CheckoutData {
  firstName: string;
  lastName: string;
  postalCode: string;
}

const defaultCheckoutData: CheckoutData = {
  firstName: 'Paco',
  lastName: 'Pil',
  postalCode: '03125'
};

export class CheckoutDataFactory {

  static create(overrides: Partial<CheckoutData> = {}): CheckoutData {
    return {
      ...defaultCheckoutData,
      ...overrides
    };
  }

}
