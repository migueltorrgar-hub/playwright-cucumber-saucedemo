export interface BookingDates {
  checkin: string;
  checkout: string;
}

export interface BookingData {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string;
}

export type BookingPatchData = Partial<BookingData>;

export interface BookingIdEntry {
  bookingid: number;
}

export type BookingDetailResponse = BookingData;

export interface BookingCreationResponse {
  bookingid: number;
  booking: BookingDetailResponse;
}

export interface AuthenticationResponse {
  token: string;
}
