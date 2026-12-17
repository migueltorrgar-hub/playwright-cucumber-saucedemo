
import {
  When,
  Then,
  Before,
  After,
  AfterStep,
  Status
} from '@cucumber/cucumber';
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
  getRestfulBookerCredentials
} from '../../config/test-config';
import {
  combineScenarioAndCleanupErrors,
  cleanupOwnedBookingsAndDispose,
  deferBookingPostOrphanRisk,
  markOwnedBookingCleanedAfterVerification,
  parseBookingPostResponseBody,
  processInvalidBookingPostResponse,
  registerBookingPostOwnership
} from '../booking-cleanup';
import {
  isAuthenticationResponse,
  isBookingCreationResponse,
  isBookingData,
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

async function readBookingPostResponseBody(world: CustomWorld): Promise<unknown> {

  const responseText = await readBookingPostResponseText(world);
  return parseBookingPostResponseBody(responseText);

}

async function readBookingPostResponseText(world: CustomWorld): Promise<string> {

  try {
    return await getApiResponse(world).text();
  } catch (error) {
    throw new Error(
      'The POST /booking response could not be read; a booking may have been created, but ownership could not be established.',
      { cause: error }
    );
  }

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

After({ tags: '@api' }, async function (this: CustomWorld) {

  const pendingBookingIds = [...this.ownedBookingIds].filter(
    (bookingId) => !this.cleanedBookingIds.has(bookingId)
  );
  const cleanupErrors: unknown[] = [];

  if (this.apiClient) {
    const apiClient = this.apiClient;

    try {
      await cleanupOwnedBookingsAndDispose(
        apiClient,
        pendingBookingIds,
        async () => {
          if (this.authToken) {
            return this.authToken;
          }

          const { username, password } = getRestfulBookerCredentials();
          return await apiClient.authenticate(username, password);
        }
      );
    } catch (cleanupError) {
      cleanupErrors.push(cleanupError);
    }
  } else if (pendingBookingIds.length > 0) {
    cleanupErrors.push(new Error(
      'Scenario-owned bookings remain, but the API client is unavailable for cleanup.'
    ));
  }

  if (
    this.deferredOrphanRiskErrors.length > 0 ||
    cleanupErrors.length > 0
  ) {
    throw combineScenarioAndCleanupErrors(
      this.scenarioError,
      this.deferredOrphanRiskErrors,
      cleanupErrors
    );
  }

});

AfterStep({ tags: '@api' }, function (this: CustomWorld, { error, result }) {

  if (
    this.scenarioError === undefined &&
    error !== undefined &&
    error !== null &&
    error !== false
  ) {
    this.scenarioError = error;
  } else if (
    this.scenarioError === undefined &&
    result.status !== Status.PASSED &&
    result.status !== Status.SKIPPED
  ) {
    this.scenarioError = new Error(
      `The scenario step failed with status ${result.status}.`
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

  markOwnedBookingCleanedAfterVerification(
    this.bookingId,
    this.bookingDeleteSucceeded ? 201 : 0,
    this.apiResponse.status(),
    this.ownedBookingIds,
    this.cleanedBookingIds
  );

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
  try {
    this.apiResponse = await getApiClient(this).createBooking(bookingData);
  } catch (error) {
    throw new Error(
      'POST /booking failed before ownership could be confirmed; a booking may have been created.',
      { cause: error }
    );
  }

  this.apiResponseBody = await readBookingPostResponseBody(this);

  const ownership = registerBookingPostOwnership(
    this.apiResponseBody,
    bookingData,
    this.ownedBookingIds
  );

  if (ownership.bookingId !== undefined) {
    this.bookingId = ownership.bookingId;
  }

  if (ownership.possibleOrphan) {
    throw new Error(
      'POST /booking did not establish ownership from a matching creation response; a booking may have been created and was not deleted.'
    );
  }

});

When('I create a booking with invalid details', async function (this: CustomWorld) {

  getRestfulBookerCredentials();

  try {
    this.apiResponse = await getApiClient(this).createBookingWithInvalidData({});
  } catch (error) {
    this.deferredOrphanRiskErrors.push(new Error(
      'POST /booking failed before a response was received; a booking may have been created and ownership could not be established.',
      { cause: error }
    ));
    return;
  }

  let responseText: string;
  try {
    responseText = await readBookingPostResponseText(this);
    this.apiResponseBody = parseBookingPostResponseBody(responseText);
  } catch (error) {
    this.apiResponseBody = undefined;
    this.deferredOrphanRiskErrors.push(
      error instanceof Error
        ? error
        : new Error(
          'The POST /booking response could not be read; a booking may have been created and ownership could not be established.',
          { cause: error }
        )
    );
    return;
  }

  const response = getApiResponse(this);
  processInvalidBookingPostResponse(
    getRestfulBookerConfig().allowLocalValidationMarker,
    response.status(),
    response.headers(),
    responseText,
    () => {
      const ownership = registerBookingPostOwnership(
        this.apiResponseBody,
        undefined,
        this.ownedBookingIds
      );

      deferBookingPostOrphanRisk(
        ownership,
        response.status(),
        this.deferredOrphanRiskErrors
      );
    }
  );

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

  this.bookingDeleteSucceeded = false;
  this.apiResponse = await getApiClient(this).deleteBooking(
    this.bookingId,
    this.authToken
  );
  this.bookingDeleteSucceeded = this.apiResponse.status() === 201;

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