import { expect, test } from '@playwright/test';
import { BookingDataFactory } from '../../src/test-data/booking.factory';
import { CheckoutDataFactory } from '../../src/test-data/checkout.factory';

function parseIsoDate(value: string): Date {
  expect(value).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  const date = new Date(`${value}T00:00:00.000Z`);

  expect(Number.isNaN(date.getTime())).toBe(false);
  expect(date.toISOString().slice(0, 10)).toBe(value);

  return date;
}

test.describe('BookingDataFactory', () => {
  test('creates a valid booking with the default values', () => {
    const booking = BookingDataFactory.create();

    expect(booking).toMatchObject({
      firstname: 'API',
      lastname: 'Test',
      totalprice: 150,
      depositpaid: true,
      additionalneeds: 'Breakfast',
      bookingdates: {
        checkin: expect.any(String),
        checkout: expect.any(String)
      }
    });
  });

  test('creates valid future ISO booking dates with checkout after check-in', () => {
    const booking = BookingDataFactory.create();
    const checkin = parseIsoDate(booking.bookingdates.checkin);
    const checkout = parseIsoDate(booking.bookingdates.checkout);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    expect(checkin.getTime()).toBeGreaterThan(today.getTime());
    expect(checkout.getTime()).toBeGreaterThan(checkin.getTime());
  });

  test('preserves the generated checkout date when only check-in is overridden', () => {
    const checkoutBefore = BookingDataFactory.create().bookingdates.checkout;
    const overrides = {
      bookingdates: {
        checkin: '2040-01-02'
      }
    };

    const booking = BookingDataFactory.create(overrides);
    const checkoutAfter = BookingDataFactory.create().bookingdates.checkout;

    expect(booking.bookingdates.checkin).toBe('2040-01-02');
    expect([checkoutBefore, checkoutAfter]).toContain(
      booking.bookingdates.checkout
    );
  });

  test('returns independent bookings and nested booking dates', () => {
    const first = BookingDataFactory.create();
    const second = BookingDataFactory.create();
    const secondCheckin = second.bookingdates.checkin;

    expect(first).not.toBe(second);
    expect(first.bookingdates).not.toBe(second.bookingdates);

    first.firstname = 'Changed';
    first.bookingdates.checkin = '2040-01-02';

    expect(second.firstname).toBe('API');
    expect(second.bookingdates.checkin).toBe(secondCheckin);
  });

  test('does not mutate the supplied overrides', () => {
    const overrides = {
      firstname: 'Override',
      bookingdates: {
        checkin: '2040-01-02'
      }
    };

    BookingDataFactory.create(overrides);

    expect(overrides).toEqual({
      firstname: 'Override',
      bookingdates: {
        checkin: '2040-01-02'
      }
    });
  });
});

test.describe('CheckoutDataFactory', () => {
  test('creates checkout data with the default values', () => {
    expect(CheckoutDataFactory.create()).toEqual({
      firstName: 'Paco',
      lastName: 'Pil',
      postalCode: '03125'
    });
  });

  test('changes only the fields supplied in partial overrides', () => {
    expect(CheckoutDataFactory.create({ postalCode: '90210' })).toEqual({
      firstName: 'Paco',
      lastName: 'Pil',
      postalCode: '90210'
    });
  });

  test('returns independent checkout data objects', () => {
    const first = CheckoutDataFactory.create();
    const second = CheckoutDataFactory.create();

    expect(first).not.toBe(second);

    first.firstName = 'Changed';

    expect(second.firstName).toBe('Paco');
  });

  test('does not mutate the supplied overrides', () => {
    const overrides = {
      postalCode: '90210'
    };

    CheckoutDataFactory.create(overrides);

    expect(overrides).toEqual({ postalCode: '90210' });
  });
});
