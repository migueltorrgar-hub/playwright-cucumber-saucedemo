
import { When, Then, Before, After, Status } from '@cucumber/cucumber';
import { APIResponse } from 'playwright';
import { randomInt } from 'node:crypto';
import { ApiClient } from '../ApiClient';
import { expect } from 'playwright/test';
import { CustomWorld } from '../../support/world';
import {
  BookingDataFactory,
  createFutureBookingDates
} from '../../test-data/booking.factory';
import {
  getRestfulBookerConfig,
  getRestfulBookerCredentials,
  RestfulBookerCredentials
} from '../../config/test-config';
import {
  isAuthenticationResponse,
  isBookingCreationResponse,
  isBookingData,
  isBookingIdEntry,
  isBookingIdList
} from '../response-validators';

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

async function getBookingIdList(world: CustomWorld) {

  const responseBody: unknown = await getApiResponse(world).json();

  if (!isBookingIdList(responseBody)) {
    throw new Error('The booking ID response did not contain a valid booking ID list.');
  }

  return responseBody;

}

async function getBookingResponseData(world: CustomWorld) {

  const responseBody: unknown = await getApiResponse(world).json();

  if (!isBookingData(responseBody)) {
    throw new Error('The booking response did not contain valid booking data.');
  }

  return responseBody;

}

function getBookingCreationResponse(world: CustomWorld) {

  const responseBody = world.apiResponseBody;

  if (!isBookingCreationResponse(responseBody)) {
    throw new Error('The create-booking response did not contain valid booking details.');
  }

  return responseBody;

}

async function selectNonexistentBookingId(world: CustomWorld): Promise<void> {

  const apiClient = getApiClient(world);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const bookingId = randomInt(1_000_000_000, 2_000_000_000);
    const response = await apiClient.getBooking(bookingId);

    if (response.status() === 404) {
      world.bookingId = bookingId;
      return;
    }

    if (response.status() !== 200) {
      throw new Error(
        `Could not verify booking ID ${bookingId} is absent; GET returned ${response.status()}.`
      );
    }
  }

  throw new Error('Could not find an unused booking ID after five GET checks.');

}

Before({ tags: '@api' }, async function (this: CustomWorld) {

  const { baseUrl } = getRestfulBookerConfig();
  const apiClient = new ApiClient();
  await apiClient.initialize(baseUrl);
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
      this.bookingCreated &&
      this.bookingId !== undefined &&
      !this.bookingDeleted
    ) {
      let token = this.authToken;

      if (!token) {
        let credentials: RestfulBookerCredentials | undefined;

        try {
          credentials = getRestfulBookerCredentials();
        } catch (error) {
          cleanupFailures.push({
            stage: 'authentication',
            message: 'Cleanup credentials are not configured.',
            cause: error
          });
        }

        if (credentials) {
          try {
            token = await this.apiClient.authenticate(
              credentials.username,
              credentials.password
            );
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

  const bookingIds = await getBookingIdList(this);
  expect(bookingIds.length).toBeGreaterThan(0);

});

Then('the API response content type should be JSON', async function (this: CustomWorld) {

  const contentType = getApiResponse(this).headers()['content-type'];

  expect(contentType).toContain('application/json');

});

// Select the first booking ID
When('I select the first booking ID', async function (this: CustomWorld) {
  const bookingIds = await getBookingIdList(this);
  const [firstBooking] = bookingIds;

  if (!firstBooking) {
    throw new Error('The booking ID response did not contain any bookings.');
  }

  this.bookingId = firstBooking.bookingid;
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
  await getBookingResponseData(this);
});

// Send GET request using a non-existent booking ID
When('I send a GET request using a non-existent booking ID', async function (this: CustomWorld) {
  this.apiResponse = await getApiClient(this).getInvalidBooking();
});

When('I select and verify a non-existent booking ID', async function (this: CustomWorld) {
  await selectNonexistentBookingId(this);
});

When('I create a booking with valid details', async function (this: CustomWorld) {

  getRestfulBookerCredentials();

  const bookingData = BookingDataFactory.createUnique();

  this.bookingData = bookingData;
  this.apiResponse = await getApiClient(this).createBooking(bookingData);
  this.apiResponseBody = await this.apiResponse.json();

  if (isBookingIdEntry(this.apiResponseBody)) {
    this.bookingId = this.apiResponseBody.bookingid;
    this.bookingCreated = true;
  }

});

When('I create a booking with invalid details', async function (this: CustomWorld) {

  getRestfulBookerCredentials();

  this.apiResponse = await getApiClient(this).createBookingWithInvalidData({});

  const responseBody = await this.apiResponse.text();

  if (responseBody.length > 0) {
    try {
      this.apiResponseBody = JSON.parse(responseBody);
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
    }
  }

  if (isBookingIdEntry(this.apiResponseBody)) {
    this.bookingId = this.apiResponseBody.bookingid;
    this.bookingCreated = true;
  }

  if (
    this.apiResponse.status() >= 200 &&
    this.apiResponse.status() < 300 &&
    !this.bookingCreated
  ) {
    throw new Error(
      'Invalid booking data unexpectedly created a booking, but the response did not contain a booking ID for cleanup.'
    );
  }

});

When('I authenticate with Restful Booker', async function (this: CustomWorld) {

  const { username, password } = getRestfulBookerCredentials();
  const response = await getApiClient(this).authenticateResponse(username, password);

  expect(response.status()).toBe(200);

  const responseBody: unknown = await response.json();

  if (!isAuthenticationResponse(responseBody)) {
    throw new Error('The authentication response did not contain a valid token.');
  }

  this.authToken = responseBody.token;

});

When('I authenticate with invalid Restful Booker credentials', async function (this: CustomWorld) {

  this.apiResponse = await getApiClient(this).authenticateResponse(
    'invalid-user',
    'invalid-password'
  );

});

Then('the authentication response should report bad credentials', async function (
  this: CustomWorld
) {

  const body: unknown = await getApiResponse(this).json();

  if (
    typeof body !== 'object' ||
    body === null ||
    !('reason' in body)
  ) {
    throw new Error('The authentication response did not contain a reason.');
  }

  expect(body.reason).toBe('Bad credentials');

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

When('I attempt to update that booking without an authentication token', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  const attemptedBookingData = BookingDataFactory.create({
    firstname: 'Unauthorized',
    lastname: 'Update',
    totalprice: 999,
    depositpaid: false,
    bookingdates: createFutureBookingDates(60),
    additionalneeds: 'Unauthorized update attempt'
  });

  this.apiResponse = await getApiClient(this).updateBooking(
    this.bookingId,
    attemptedBookingData
  );

});

When('I attempt to update that booking with an invalid authentication token', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  const attemptedBookingData = BookingDataFactory.create({
    firstname: 'Unauthorized',
    lastname: 'Update',
    totalprice: 999,
    depositpaid: false,
    bookingdates: createFutureBookingDates(60),
    additionalneeds: 'Unauthorized update attempt'
  });

  this.apiResponse = await getApiClient(this).updateBooking(
    this.bookingId,
    attemptedBookingData,
    'invalid-phase-one-token'
  );

});

When('I attempt to delete that booking without an authentication token', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to delete.');
  }

  this.apiResponse = await getApiClient(this).deleteBooking(this.bookingId);

});

When('I attempt to delete that booking with an invalid authentication token', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to delete.');
  }

  this.apiResponse = await getApiClient(this).deleteBooking(
    this.bookingId,
    'invalid-phase-one-token'
  );

});

When('I patch only the firstname of that booking', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  if (!this.bookingData) {
    throw new Error('No original booking details are available for comparison.');
  }

  if (!this.authToken) {
    throw new Error('No authentication token is available to update the booking.');
  }

  const firstname = `${this.bookingData.firstname}-patched`;
  this.updatedBookingData = {
    ...this.bookingData,
    firstname
  };

  this.apiResponse = await getApiClient(this).patchBooking(
    this.bookingId,
    { firstname },
    this.authToken
  );

});

When('I attempt to patch that booking without an authentication token', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  if (!this.bookingData) {
    throw new Error('No original booking details are available for comparison.');
  }

  this.apiResponse = await getApiClient(this).patchBooking(
    this.bookingId,
    { firstname: `${this.bookingData.firstname}-unauthorized` }
  );

});

When('I attempt to patch that booking with an invalid authentication token', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  if (!this.bookingData) {
    throw new Error('No original booking details are available for comparison.');
  }

  this.apiResponse = await getApiClient(this).patchBooking(
    this.bookingId,
    { firstname: `${this.bookingData.firstname}-unauthorized` },
    'invalid-phase-one-token'
  );

});

When('I patch a non-existent booking with a new firstname', async function (
  this: CustomWorld
) {

  if (this.bookingId === undefined) {
    throw new Error('No non-existent booking ID is available to update.');
  }

  if (!this.authToken) {
    throw new Error('No authentication token is available to update the booking.');
  }

  this.apiResponse = await getApiClient(this).patchBooking(
    this.bookingId,
    { firstname: 'Nonexistent-booking-patch' },
    this.authToken
  );

});

When('I update that booking with new details', async function (this: CustomWorld) {

  if (this.bookingId === undefined) {
    throw new Error('No booking ID is available to update.');
  }

  if (!this.authToken) {
    throw new Error('No authentication token is available to update the booking.');
  }

  const updatedBookingData = BookingDataFactory.create({
    firstname: 'Updated',
    lastname: 'Booking',
    totalprice: 250,
    depositpaid: false,
    bookingdates: createFutureBookingDates(60),
    additionalneeds: 'Dinner'
  });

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

  const responseBody = getBookingCreationResponse(this);

  expect(responseBody.bookingid).toBeGreaterThan(0);
  expect(this.bookingId).toBe(responseBody.bookingid);

});

Then('the created booking should match the submitted details', async function (
  this: CustomWorld
) {

  const responseBody = getBookingCreationResponse(this);

  expect(this.bookingData).toBeDefined();
  expect(responseBody.booking).toEqual(this.bookingData);

});

Then('the retrieved booking should match the updated details', async function (
  this: CustomWorld
) {

  if (!this.updatedBookingData) {
    throw new Error('No updated booking details are available for comparison.');
  }

  const booking = await getBookingResponseData(this);
  expect(booking).toEqual(this.updatedBookingData);

});

Then('the retrieved booking should reflect the partial update', async function (
  this: CustomWorld
) {

  if (!this.bookingData || !this.updatedBookingData) {
    throw new Error('Original or updated booking details are unavailable for comparison.');
  }

  const booking = await getBookingResponseData(this);

  expect(booking.firstname).toBe(this.updatedBookingData.firstname);
  expect(booking.firstname).not.toBe(this.bookingData.firstname);
  expect(booking).toEqual(this.updatedBookingData);

});

Then('the unauthorized response should report forbidden', async function (
  this: CustomWorld
) {

  expect(await getApiResponse(this).text()).toBe('Forbidden');

});

Then('the retrieved booking should match its original details', async function (
  this: CustomWorld
) {

  if (!this.bookingData) {
    throw new Error('No original booking details are available for comparison.');
  }

  expect(await getBookingResponseData(this)).toEqual(this.bookingData);

});