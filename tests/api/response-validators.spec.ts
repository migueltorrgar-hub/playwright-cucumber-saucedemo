import { expect, test } from '@playwright/test';
import {
  isAuthenticationResponse,
  isBookingCreationResponse,
  isBookingData,
  isBookingDates,
  isBookingIdEntry,
  isBookingIdList
} from '../../src/api/response-validators';
import { BookingData } from '../../src/api/types';

function createBooking(): BookingData {

  return {
    firstname: 'API',
    lastname: 'Validation',
    totalprice: 125,
    depositpaid: true,
    bookingdates: {
      checkin: '2028-02-29',
      checkout: '2028-03-04'
    },
    additionalneeds: 'Breakfast'
  };

}

function createBookingRecord(): Record<string, unknown> {

  return { ...createBooking() };

}

test.describe('API response validators', () => {

  test('accepts valid booking data and optional additional needs', () => {

    expect(isBookingData(createBooking())).toBe(true);

    const bookingWithoutAdditionalNeeds = createBooking();
    delete bookingWithoutAdditionalNeeds.additionalneeds;

    expect(isBookingData(bookingWithoutAdditionalNeeds)).toBe(true);

  });

  test('accepts valid booking dates', () => {

    expect(isBookingDates({
      checkin: '2028-02-29',
      checkout: '2028-03-04'
    })).toBe(true);

  });

  test('accepts valid booking ID entries and lists', () => {

    expect(isBookingIdEntry({ bookingid: 42 })).toBe(true);
    expect(isBookingIdList([{ bookingid: 42 }, { bookingid: 84 }])).toBe(true);
    expect(isBookingIdList([])).toBe(true);

  });

  test('accepts valid booking creation responses', () => {

    expect(isBookingCreationResponse({
      bookingid: 42,
      booking: createBooking()
    })).toBe(true);

  });

  test('accepts valid authentication responses', () => {

    expect(isAuthenticationResponse({ token: 'test-token' })).toBe(true);

  });

  test('rejects missing required fields', () => {

    const bookingWithoutLastname = createBookingRecord();
    delete bookingWithoutLastname.lastname;
    const datesWithoutCheckout: Record<string, unknown> = {
      checkin: '2028-02-29'
    };

    expect(isBookingData(bookingWithoutLastname)).toBe(false);
    expect(isBookingDates(datesWithoutCheckout)).toBe(false);
    expect(isBookingIdEntry({})).toBe(false);
    expect(isBookingCreationResponse({
      bookingid: 42
    })).toBe(false);
    expect(isAuthenticationResponse({})).toBe(false);

  });

  test('rejects incorrect booking property types', () => {

    expect(isBookingData({
      ...createBooking(),
      firstname: 123
    })).toBe(false);
    expect(isBookingData({
      ...createBooking(),
      totalprice: '125'
    })).toBe(false);
    expect(isBookingData({
      ...createBooking(),
      depositpaid: 'true'
    })).toBe(false);
    expect(isBookingData({
      ...createBooking(),
      additionalneeds: 123
    })).toBe(false);

  });

  test('rejects invalid booking IDs', () => {

    for (const bookingid of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '42']) {
      expect(isBookingIdEntry({ bookingid })).toBe(false);
    }

    expect(isBookingIdList([{ bookingid: 42 }, { bookingid: 0 }])).toBe(false);
    expect(isBookingIdList({ bookingid: 42 })).toBe(false);

  });

  test('rejects malformed and impossible calendar dates', () => {

    const invalidDates = [
      { checkin: '2028-2-29', checkout: '2028-03-04' },
      { checkin: '2027-02-29', checkout: '2027-03-04' },
      { checkin: '2028-04-31', checkout: '2028-05-04' },
      { checkin: '0000-01-01', checkout: '0000-01-02' }
    ];

    for (const dates of invalidDates) {
      expect(isBookingDates(dates)).toBe(false);
    }

  });

  test('rejects invalid nested booking objects', () => {

    expect(isBookingData({
      ...createBooking(),
      bookingdates: null
    })).toBe(false);
    expect(isBookingCreationResponse({
      bookingid: 42,
      booking: {
        ...createBooking(),
        depositpaid: 'true'
      }
    })).toBe(false);

  });

  test('allows additional unexpected properties', () => {

    expect(isBookingData({
      ...createBooking(),
      room: { floor: 2 }
    })).toBe(true);
    expect(isBookingDates({
      checkin: '2028-02-29',
      checkout: '2028-03-04',
      note: 'ignored'
    })).toBe(true);
    expect(isBookingIdEntry({
      bookingid: 42,
      source: 'test'
    })).toBe(true);
    expect(isBookingCreationResponse({
      bookingid: 42,
      booking: createBooking(),
      metadata: { source: 'test' }
    })).toBe(true);
    expect(isAuthenticationResponse({
      token: 'test-token',
      expiresIn: 3600
    })).toBe(true);

  });

});
