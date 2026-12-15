import {
  AuthenticationResponse,
  BookingCreationResponse,
  BookingData,
  BookingDates,
  BookingIdEntry
} from './types';

function isRecord(value: unknown): value is Record<string, unknown> {

  return typeof value === 'object' && value !== null && !Array.isArray(value);

}

function hasOwnProperty(
  value: Record<string, unknown>,
  property: string
): boolean {

  return Object.prototype.hasOwnProperty.call(value, property);

}

function isPositiveSafeInteger(value: unknown): value is number {

  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0
  );

}

function isValidCalendarDate(value: unknown): value is string {

  if (typeof value !== 'string') {
    return false;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12) {
    return false;
  }

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  let maximumDay: number;

  switch (month) {
    case 2:
      maximumDay = isLeapYear ? 29 : 28;
      break;
    case 4:
    case 6:
    case 9:
    case 11:
      maximumDay = 30;
      break;
    default:
      maximumDay = 31;
  }

  return day >= 1 && day <= maximumDay;

}

export function isBookingIdEntry(value: unknown): value is BookingIdEntry {

  return (
    isRecord(value) &&
    hasOwnProperty(value, 'bookingid') &&
    isPositiveSafeInteger(value.bookingid)
  );

}

export function isBookingIdList(value: unknown): value is BookingIdEntry[] {

  return Array.isArray(value) && value.every(isBookingIdEntry);

}

export function isBookingDates(value: unknown): value is BookingDates {

  return (
    isRecord(value) &&
    hasOwnProperty(value, 'checkin') &&
    hasOwnProperty(value, 'checkout') &&
    isValidCalendarDate(value.checkin) &&
    isValidCalendarDate(value.checkout)
  );

}

export function isBookingData(value: unknown): value is BookingData {

  if (
    !isRecord(value) ||
    !hasOwnProperty(value, 'firstname') ||
    !hasOwnProperty(value, 'lastname') ||
    !hasOwnProperty(value, 'totalprice') ||
    !hasOwnProperty(value, 'depositpaid') ||
    !hasOwnProperty(value, 'bookingdates') ||
    typeof value.firstname !== 'string' ||
    typeof value.lastname !== 'string' ||
    typeof value.totalprice !== 'number' ||
    !Number.isFinite(value.totalprice) ||
    typeof value.depositpaid !== 'boolean' ||
    !isBookingDates(value.bookingdates)
  ) {
    return false;
  }

  return (
    !hasOwnProperty(value, 'additionalneeds') ||
    typeof value.additionalneeds === 'string'
  );

}

export function isBookingCreationResponse(
  value: unknown
): value is BookingCreationResponse {

  return (
    isBookingIdEntry(value) &&
    isRecord(value) &&
    hasOwnProperty(value, 'booking') &&
    isBookingData(value.booking)
  );

}

export function isAuthenticationResponse(
  value: unknown
): value is AuthenticationResponse {

  return (
    isRecord(value) &&
    hasOwnProperty(value, 'token') &&
    typeof value.token === 'string'
  );

}
