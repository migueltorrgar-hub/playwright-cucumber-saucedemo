
import { When, Then, Before, After, Status } from '@cucumber/cucumber';
import { APIResponse } from 'playwright';
import { ApiClient } from '../ApiClient';
import { expect } from 'playwright/test';
import { CustomWorld } from '../../support/world';
import { BookingData } from '../types';

function getApiClient(world: CustomWorld): ApiClient {

  if (!world.apiClient) {
    throw new Error('The API client has not been initialized for this scenario.');
  }

  return world.apiClient;

}

function getApiResponse(world: CustomWorld): APIResponse {

  if (!world.apiResponse) {
    throw new Error('No API response is available for this scenario.');
  }

  return world.apiResponse;

}

function hasBookingId(body: unknown): body is { bookingid: number } {

  return (
    typeof body === 'object' &&
    body !== null &&
    'bookingid' in body &&
    typeof body.bookingid === 'number'
  );

}

function isCreatedBookingResponse(
  body: unknown
): body is { bookingid: number; booking: unknown } {

  return (
    hasBookingId(body) &&
    'booking' in body
  );

}

Before({ tags: '@api' }, async function (this: CustomWorld) {

  const apiClient = new ApiClient();
  await apiClient.initialize();
  this.apiClient = apiClient;

});

After({ tags: '@api' }, async function (this: CustomWorld, { result }) {

  const cleanupFailures: Array<{
    stage: 'authentication' | 'DELETE' | 'APIRequestContext disposal';
    message: string;
    cause: unknown;
  }> = [];

  try {
    if (
      this.apiClient &&
      this.bookingId !== undefined &&
      this.bookingData !== undefined &&
      !this.bookingDeleted
    ) {
      let token = this.authToken;

      if (!token) {
        const username = process.env.RESTFUL_BOOKER_USERNAME;
        const password = process.env.RESTFUL_BOOKER_PASSWORD;

        if (!username || !password) {
          cleanupFailures.push({
            stage: 'authentication',
            message: 'Cleanup credentials are not configured.',
            cause: new Error(
              'RESTFUL_BOOKER_USERNAME and RESTFUL_BOOKER_PASSWORD are required.'
            )
          });
        } else {
          try {
            token = await this.apiClient.authenticate(username, password);
          } catch (error) {
            cleanupFailures.push({
              stage: 'authentication',
              message: 'Authentication failed while cleaning up the test booking.',
              cause: error
            });
          }
        }
      }

      if (token) {
        try {
          const deleteResponse = await this.apiClient.deleteBooking(
            this.bookingId,
            token
          );

          if (deleteResponse.status() !== 201) {
            cleanupFailures.push({
              stage: 'DELETE',
              message: `Deleting the test booking failed with status ${deleteResponse.status()}.`,
              cause: new Error(`Unexpected DELETE status ${deleteResponse.status()}.`)
            });
          }
        } catch (error) {
          cleanupFailures.push({
            stage: 'DELETE',
            message: 'The test booking could not be deleted.',
            cause: error
          });
        }
      }
    }
  } finally {
    if (this.apiClient) {
      try {
        await this.apiClient.dispose();
      } catch (error) {
        cleanupFailures.push({
          stage: 'APIRequestContext disposal',
          message: 'The API request context could not be disposed.',
          cause: error
        });
      }
    }
  }

  for (const cleanupFailure of cleanupFailures) {
    console.error(
      `API scenario cleanup error [${cleanupFailure.stage}]: ${cleanupFailure.message}`
    );
  }

  if (cleanupFailures.length > 0 && result?.status === Status.PASSED) {
    const failedStages = [
      ...new Set(cleanupFailures.map((cleanupFailure) => cleanupFailure.stage))
    ];
    const safeErrors = cleanupFailures.map(
      (cleanupFailure) => new Error(cleanupFailure.message)
    );

    throw new AggregateError(
      safeErrors,
      `API scenario cleanup failed during: ${failedStages.join(', ')}.`
    );
  }

});

// Send GET request
When('I send a GET request to retrieve all booking IDs', async function (this: CustomWorld) {

  this.apiResponse = await getApiClient(this).getBookingIds();

});

// Validate response status
Then('the API response status should be {int}', async function (
  this: CustomWorld,
  statusCode: number
) {

  expect(getApiResponse(this).status()).toBe(statusCode);

});

// Validate booking IDs
Then('the API response should contain booking IDs', async function (this: CustomWorld) {

  const bookingIds = await getApiResponse(this).json();

  expect(Array.isArray(bookingIds)).toBe(true);
  expect(bookingIds.length).toBeGreaterThan(0);

  for (const booking of bookingIds) {

    expect(booking).toHaveProperty('bookingid');
    expect(typeof booking.bookingid).toBe('number');
    expect(booking.bookingid).toBeGreaterThan(0);

  }

});

Then('the API response content type should be JSON', async function (this: CustomWorld) {

  const contentType = getApiResponse(this).headers()['content-type'];

  expect(contentType).toContain('application/json');

});

// Select the first booking ID
When('I select the first booking ID', async function (this: CustomWorld) {
  const bookingIds = await getApiResponse(this).json();

  this.bookingId = bookingIds[0].bookingid;

  expect(this.bookingId).toBeGreaterThan(0);
});

// Retrieve a booking by ID
When('I send a GET request to retrieve that booking', async function (this: CustomWorld) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID has been selected for this scenario.');
  }

  this.apiResponse = await getApiClient(this).getBooking(this.bookingId);

});

// Validate booking details
Then('the booking response should contain booking details', async function (this: CustomWorld) {
  const booking = await getApiResponse(this).json();

  expect(booking).toHaveProperty('firstname');
  expect(booking).toHaveProperty('lastname');
  expect(booking).toHaveProperty('totalprice');
  expect(booking).toHaveProperty('depositpaid');
  expect(booking).toHaveProperty('bookingdates');
});

// Send GET request using a non-existent booking ID
When('I send a GET request using a non-existent booking ID', async function (this: CustomWorld) {
  this.apiResponse = await getApiClient(this).getInvalidBooking();
});

When('I create a booking with valid details', async function (this: CustomWorld) {

  if (
    !process.env.RESTFUL_BOOKER_USERNAME ||
    !process.env.RESTFUL_BOOKER_PASSWORD
  ) {
    throw new Error(
      'RESTFUL_BOOKER_USERNAME and RESTFUL_BOOKER_PASSWORD must be configured before creating a test booking.'
    );
  }

  const bookingData: BookingData = {
    firstname: 'API',
    lastname: 'Test',
    totalprice: 150,
    depositpaid: true,
    bookingdates: {
      checkin: '2026-01-01',
      checkout: '2026-01-05'
    },
    additionalneeds: 'Breakfast'
  };

  this.bookingData = bookingData;
  this.apiResponse = await getApiClient(this).createBooking(bookingData);
  this.apiResponseBody = await this.apiResponse.json();

  if (hasBookingId(this.apiResponseBody)) {
    this.bookingId = this.apiResponseBody.bookingid;
  }

});

When('I authenticate with Restful Booker', async function (this: CustomWorld) {

  const username = process.env.RESTFUL_BOOKER_USERNAME;
  const password = process.env.RESTFUL_BOOKER_PASSWORD;

  if (!username || !password) {
    throw new Error(
      'RESTFUL_BOOKER_USERNAME and RESTFUL_BOOKER_PASSWORD must be configured before authentication.'
    );
  }

  this.authToken = await getApiClient(this).authenticate(username, password);

});

When('I delete that booking', async function (this: CustomWorld) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to delete.');
  }

  if (!this.authToken) {
    throw new Error('No authentication token is available to delete the booking.');
  }

  this.apiResponse = await getApiClient(this).deleteBooking(
    this.bookingId,
    this.authToken
  );
  this.bookingDeleted = this.apiResponse.status() === 201;

});

When('I update that booking with new details', async function (this: CustomWorld) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  if (!this.authToken) {
    throw new Error('No authentication token is available to update the booking.');
  }

  const updatedBookingData: BookingData = {
    firstname: 'Updated',
    lastname: 'Booking',
    totalprice: 250,
    depositpaid: false,
    bookingdates: {
      checkin: '2026-02-01',
      checkout: '2026-02-05'
    },
    additionalneeds: 'Dinner'
  };

  this.updatedBookingData = updatedBookingData;
  this.apiResponse = await getApiClient(this).updateBooking(
    this.bookingId,
    updatedBookingData,
    this.authToken
  );

});

Then('the API response should contain the generated booking ID', async function (
  this: CustomWorld
) {

  const responseBody = this.apiResponseBody;

  expect(isCreatedBookingResponse(responseBody)).toBe(true);

  if (!isCreatedBookingResponse(responseBody)) {
    throw new Error('The create-booking response did not contain a booking ID.');
  }

  expect(responseBody.bookingid).toBeGreaterThan(0);
  expect(this.bookingId).toBe(responseBody.bookingid);

});

Then('the created booking should match the submitted details', async function (
  this: CustomWorld
) {

  const responseBody = this.apiResponseBody;

  expect(isCreatedBookingResponse(responseBody)).toBe(true);

  if (!isCreatedBookingResponse(responseBody)) {
    throw new Error('The create-booking response did not contain booking details.');
  }

  expect(this.bookingData).toBeDefined();
  expect(responseBody.booking).toEqual(this.bookingData);

});

Then('the retrieved booking should match the updated details', async function (
  this: CustomWorld
) {

  if (!this.updatedBookingData) {
    throw new Error('No updated booking details are available for comparison.');
  }

  const booking = await getApiResponse(this).json();
  expect(booking).toEqual(this.updatedBookingData);

});