
import { APIRequestContext, APIResponse, request } from 'playwright';

export class ApiClient {

  private apiContext!: APIRequestContext;

  // Initialize API request context
  async initialize(): Promise<void> {

    this.apiContext = await request.newContext({
      baseURL: 'https://restful-booker.herokuapp.com'
    });

  }

  // Get all booking IDs
  async getBookingIds(): Promise<APIResponse> {

    return await this.apiContext.get('/booking');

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

}
