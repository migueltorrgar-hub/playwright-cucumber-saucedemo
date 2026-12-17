import { isDeepStrictEqual } from 'node:util';
import { APIResponse } from 'playwright';
import { ApiClient } from './ApiClient';
import { isBookingCreationResponse } from './response-validators';
import { BookingData } from './types';

type BookingCleanupClient = Pick<
  ApiClient,
  'deleteBooking' | 'getBooking' | 'dispose'
>;

export interface BookingPostOwnership {
  bookingId?: number;
  possibleOrphan: boolean;
}

export function isSafeLocalValidationRejection(
  allowLocalValidationMarker: boolean,
  responseStatus: number,
  responseHeaders: Readonly<Record<string, string>>,
  responseText: string
): boolean {

  const validationMarker = Object.entries(responseHeaders)
    .find(([name]) => name.toLowerCase() === 'x-restful-booker-error')?.[1];
  const contentType = Object.entries(responseHeaders)
    .find(([name]) => name.toLowerCase() === 'content-type')?.[1];

  return (
    allowLocalValidationMarker &&
    responseStatus === 500 &&
    validationMarker === 'INVALID_BOOKING' &&
    responseText === 'Internal Server Error' &&
    contentType !== undefined &&
    /^text\/plain(?:\s*;\s*charset=utf-8)?$/i.test(contentType)
  );

}

export function processInvalidBookingPostResponse(
  allowLocalValidationMarker: boolean,
  responseStatus: number,
  responseHeaders: Readonly<Record<string, string>>,
  responseText: string,
  handleUntrustedResponse: () => void
): boolean {

  if (isSafeLocalValidationRejection(
    allowLocalValidationMarker,
    responseStatus,
    responseHeaders,
    responseText
  )) {
    return true;
  }

  handleUntrustedResponse();
  return false;

}

export function markOwnedBookingCleanedAfterVerification(
  bookingId: number,
  deleteStatus: number,
  getStatus: number,
  ownedBookingIds: ReadonlySet<number>,
  cleanedBookingIds: Set<number>
): void {

  if (
    deleteStatus === 201 &&
    getStatus === 404 &&
    ownedBookingIds.has(bookingId)
  ) {
    cleanedBookingIds.add(bookingId);
  }

}

export function parseBookingPostResponseBody(responseText: string): unknown {

  if (responseText.length === 0) {
    return undefined;
  }

  try {
    return JSON.parse(responseText) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return undefined;
    }
    throw error;
  }

}

export function registerBookingPostOwnership(
  responseBody: unknown,
  expectedBooking: BookingData | undefined,
  ownedBookingIds: Set<number>
): BookingPostOwnership {

  if (
    expectedBooking &&
    isBookingCreationResponse(responseBody) &&
    isDeepStrictEqual(responseBody.booking, expectedBooking)
  ) {
    ownedBookingIds.add(responseBody.bookingid);
    return {
      bookingId: responseBody.bookingid,
      possibleOrphan: false
    };
  }

  return {
    possibleOrphan: true
  };

}

export function combineScenarioAndCleanupErrors(
  scenarioError: unknown | undefined,
  deferredOrphanRiskErrors: readonly unknown[],
  cleanupErrors: readonly unknown[]
): AggregateError {

  const hasScenarioError =
    scenarioError !== undefined &&
    scenarioError !== false;
  const errors: unknown[] = [];

  if (hasScenarioError) {
    errors.push(scenarioError);
  }
  errors.push(...deferredOrphanRiskErrors, ...cleanupErrors);

  return new AggregateError(
    errors,
    'The API scenario had deferred orphan risks or cleanup failures.'
  );

}

export function deferBookingPostOrphanRisk(
  ownership: BookingPostOwnership,
  responseStatus: number,
  deferredOrphanRiskErrors: Error[]
): void {

  if (!ownership.possibleOrphan) {
    return;
  }

  deferredOrphanRiskErrors.push(new Error(
    `POST /booking returned status ${responseStatus}; a booking may have been created, but ownership could not be established and it will not be deleted.`
  ));

}

export async function cleanupOwnedBookingsAndDispose(
  apiClient: BookingCleanupClient,
  ownedBookingIds: Iterable<number>,
  getToken: () => Promise<string>
): Promise<void> {

  const bookingIds = [...new Set(ownedBookingIds)];
  const failures: Error[] = [];
  let token: string | undefined;
  let authenticationFailed = false;

  if (bookingIds.length > 0) {
    try {
      token = await getToken();
    } catch (error) {
      authenticationFailed = true;
      failures.push(new Error(
        'Authentication failed while cleaning up scenario-owned bookings.',
        { cause: error }
      ));
    }
  }

  try {
    if (!authenticationFailed) {
      for (const bookingId of bookingIds) {
        let deleteResponse: APIResponse | undefined;

        try {
          deleteResponse = await apiClient.deleteBooking(bookingId, token);
          const status = deleteResponse.status();

          if (status !== 201) {
            failures.push(new Error(
              `Deleting scenario-owned booking ${bookingId} returned ${status}; expected 201.`
            ));
          }
        } catch (error) {
          failures.push(new Error(
            `Deleting scenario-owned booking ${bookingId} failed.`,
            { cause: error }
          ));
        } finally {
          if (deleteResponse) {
            try {
              await deleteResponse.dispose();
            } catch (error) {
              failures.push(new Error(
                `Disposing the DELETE response for booking ${bookingId} failed.`,
                { cause: error }
              ));
            }
          }
        }

        let getResponse: APIResponse | undefined;

        try {
          getResponse = await apiClient.getBooking(bookingId);
          const status = getResponse.status();

          if (status !== 404) {
            failures.push(new Error(
              `Verifying deletion of scenario-owned booking ${bookingId} returned ${status}; expected 404.`
            ));
          }
        } catch (error) {
          failures.push(new Error(
            `Verifying deletion of scenario-owned booking ${bookingId} failed.`,
            { cause: error }
          ));
        } finally {
          if (getResponse) {
            try {
              await getResponse.dispose();
            } catch (error) {
              failures.push(new Error(
                `Disposing the GET response for booking ${bookingId} failed.`,
                { cause: error }
              ));
            }
          }
        }
      }
    }
  } finally {
    try {
      await apiClient.dispose();
    } catch (error) {
      failures.push(new Error(
        'Disposing the API request context failed after booking cleanup.',
        { cause: error }
      ));
    }
  }

  if (failures.length > 0) {
    throw new AggregateError(
      failures,
      `API cleanup failed for ${failures.length} operation(s).`
    );
  }

}
