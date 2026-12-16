
import { APIRequestContext, APIResponse, request } from 'playwright';
import { BookingData, BookingPatchData } from './types';

export type JsonPayload =
  | string
  | number
  | boolean
  | null
  | JsonPayload[]
  | { [key: string]: JsonPayload };

export class ApiClient {

  private apiContext!: APIRequestContext;

  // Initialize API request context
  async initialize(baseUrl: string): Promise<void> {

    this.apiContext = await request.newContext({
      baseURL: baseUrl
    });

  }

  // Get all booking IDs
  async getBookingIds(): Promise<APIResponse> {

    return await this.apiContext.get('/booking');

  }

  // Create a booking
  async createBooking(bookingData: BookingData): Promise<APIResponse> {

    return await this.apiContext.post('/booking', {
      data: bookingData
    });

  }

  async createBookingWithRawPayload(payload: JsonPayload): Promise<APIResponse> {

    return await this.apiContext.post('/booking', {
      data: JSON.stringify(payload),
      headers: {
        'Content-Type': 'application/json'
      }
    });

  }

  // Create a booking with potentially invalid data
  async createBookingWithInvalidData(
    bookingData: Partial<BookingData>
  ): Promise<APIResponse> {

    return await this.apiContext.post('/booking', {
      data: bookingData
    });

  }

  // Update a booking
  async updateBooking(
    bookingId: number,
    bookingData: BookingData,
    token?: string
  ): Promise<APIResponse> {

    return await this.apiContext.put(`/booking/${bookingId}`, {
      data: bookingData,
      ...this.bookingAuthOptions(token)
    });

  }

  async updateBookingWithRawPayload(
    bookingId: number,
    payload: JsonPayload,
    token?: string
  ): Promise<APIResponse> {

    return await this.apiContext.put(`/booking/${bookingId}`, {
      data: JSON.stringify(payload),
      headers: {
        'Content-Type': 'application/json',
        ...this.bookingAuthOptions(token).headers
      }
    });

  }

  // Partially update a booking
  async patchBooking(
    bookingId: number,
    bookingData: BookingPatchData,
    token?: string
  ): Promise<APIResponse> {

    return await this.apiContext.patch(`/booking/${bookingId}`, {
      data: bookingData,
      ...this.bookingAuthOptions(token)
    });

  }

  async patchBookingWithRawPayload(
    bookingId: number,
    payload: JsonPayload,
    token?: string
  ): Promise<APIResponse> {

    return await this.apiContext.patch(`/booking/${bookingId}`, {
      data: JSON.stringify(payload),
      headers: {
        'Content-Type': 'application/json',
        ...this.bookingAuthOptions(token).headers
      }
    });

  }

  // Authenticate with Restful Booker
  async authenticate(username: string, password: string): Promise<string> {

    const response = await this.authenticateResponse(username, password);

    if (response.status() !== 200) {
      throw new Error(
        `Restful Booker authentication failed with status ${response.status()}.`
      );
    }

    const body: unknown = await response.json();

    if (
      typeof body !== 'object' ||
      body === null ||
      !('token' in body) ||
      typeof body.token !== 'string'
    ) {
      throw new Error('Restful Booker authentication response did not contain a token.');
    }

    return body.token;

  }

  // Authenticate and expose the raw response for negative authentication tests
  async authenticateResponse(
    username: string,
    password: string
  ): Promise<APIResponse> {

    return await this.apiContext.post('/auth', {
      data: {
        username,
        password
      }
    });

  }

  // Delete a booking for scenario cleanup
  async deleteBooking(bookingId: number, token?: string): Promise<APIResponse> {

    return await this.apiContext.delete(
      `/booking/${bookingId}`,
      this.bookingAuthOptions(token)
    );

  }

  // Get a booking by ID
  async getBooking(bookingId: number): Promise<APIResponse> {
  return await this.apiContext.get(`/booking/${bookingId}`);
  }

  // Dispose API request context
  async dispose(): Promise<void> {

    await this.apiContext.dispose();

  }

  // Get a booking using an invalid ID
  async getInvalidBooking(): Promise<APIResponse> {
  return await this.apiContext.get('/booking/999999999');
  }

  private bookingAuthOptions(token?: string): { headers: { Cookie: string } } {

    return {
      headers: {
        Cookie: token === undefined ? '' : `token=${token}`
      }
    };

  }

}
