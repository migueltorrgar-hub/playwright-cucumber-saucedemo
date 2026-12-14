import { randomUUID } from 'node:crypto';
import type { BookingData, BookingDates } from '../api/types';

type BookingDataOverrides = Partial<Omit<BookingData, 'bookingdates'>> & {
  bookingdates?: Partial<BookingDates>;
};

const DEFAULT_DAYS_UNTIL_CHECKIN = 30;
const DEFAULT_STAY_LENGTH_DAYS = 4;

const defaultBookingData: Omit<BookingData, 'bookingdates'> = {
  firstname: 'API',
  lastname: 'Test',
  totalprice: 150,
  depositpaid: true,
  additionalneeds: 'Breakfast'
};

function formatIsoDate(date: Date): string {

  const isoDate = date.toISOString().slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new RangeError('Booking date is outside the supported ISO date range.');
  }

  return isoDate;

}

export function createFutureBookingDates(
  daysUntilCheckin: number = DEFAULT_DAYS_UNTIL_CHECKIN,
  stayLengthDays: number = DEFAULT_STAY_LENGTH_DAYS
): BookingDates {

  if (!Number.isSafeInteger(daysUntilCheckin) || daysUntilCheckin < 1) {
    throw new RangeError('Days until check-in must be a positive safe integer.');
  }

  if (!Number.isSafeInteger(stayLengthDays) || stayLengthDays < 1) {
    throw new RangeError('Stay length must be a positive safe integer.');
  }

  const checkinDate = new Date();
  checkinDate.setUTCHours(0, 0, 0, 0);
  checkinDate.setUTCDate(checkinDate.getUTCDate() + daysUntilCheckin);

  const checkoutDate = new Date(checkinDate.getTime());
  checkoutDate.setUTCDate(checkoutDate.getUTCDate() + stayLengthDays);

  return {
    checkin: formatIsoDate(checkinDate),
    checkout: formatIsoDate(checkoutDate)
  };

}

export class BookingDataFactory {

  static create(overrides: BookingDataOverrides = {}): BookingData {

    const { bookingdates, ...bookingOverrides } = overrides;

    return {
      ...defaultBookingData,
      ...bookingOverrides,
      bookingdates: {
        ...createFutureBookingDates(),
        ...bookingdates
      }
    };

  }

  static createUnique(
    uniqueKey: string = randomUUID(),
    overrides: BookingDataOverrides = {}
  ): BookingData {

    if (uniqueKey.trim().length === 0) {
      throw new Error('Booking data unique key must not be empty.');
    }

    const firstname = overrides.firstname ?? defaultBookingData.firstname;

    return this.create({
      ...overrides,
      firstname: `${firstname}-${uniqueKey}`
    });

  }

}
