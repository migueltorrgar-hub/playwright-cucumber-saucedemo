
import { When, Then, Before, After } from '@cucumber/cucumber';
import { APIResponse } from 'playwright';
import { ApiClient } from '../ApiClient';
import { expect } from 'playwright/test';

let apiClient: ApiClient;
let response: APIResponse;
let selectedBookingId: number;

Before({ tags: '@api' }, async () => {

  apiClient = new ApiClient();

  await apiClient.initialize();

});

After({ tags: '@api' }, async () => {

  await apiClient.dispose();

});

// Send GET request
When('I send a GET request to retrieve all booking IDs', async () => {

  response = await apiClient.getBookingIds();

});

// Validate response status
Then('the API response status should be {int}', async (statusCode: number) => {

  expect(response.status()).toBe(statusCode);

});

// Validate booking IDs
Then('the API response should contain booking IDs', async () => {

  const bookingIds = await response.json();

  expect(Array.isArray(bookingIds)).toBe(true);
  expect(bookingIds.length).toBeGreaterThan(0);

  for (const booking of bookingIds) {

    expect(booking).toHaveProperty('bookingid');
    expect(typeof booking.bookingid).toBe('number');
    expect(booking.bookingid).toBeGreaterThan(0);

  }

});

Then('the API response content type should be JSON', async () => {

  const contentType = response.headers()['content-type'];

  expect(contentType).toContain('application/json');

});

// Select the first booking ID
When('I select the first booking ID', async () => {
  const bookingIds = await response.json();

  selectedBookingId = bookingIds[0].bookingid;

  expect(selectedBookingId).toBeGreaterThan(0);
});

// Retrieve a booking by ID
When('I send a GET request to retrieve that booking', async () => {
  response = await apiClient.getBooking(selectedBookingId);
});

// Validate booking details
Then('the booking response should contain booking details', async () => {
  const booking = await response.json();

  expect(booking).toHaveProperty('firstname');
  expect(booking).toHaveProperty('lastname');
  expect(booking).toHaveProperty('totalprice');
  expect(booking).toHaveProperty('depositpaid');
  expect(booking).toHaveProperty('bookingdates');
});

// Send GET request using a non-existent booking ID
When('I send a GET request using a non-existent booking ID', async () => {
  response = await apiClient.getInvalidBooking();
});