import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { expect, test } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient';
import {
  cleanupOwnedBookingsAndDispose,
  combineScenarioAndCleanupErrors,
  deferBookingPostOrphanRisk,
  isSafeLocalValidationRejection,
  markOwnedBookingCleanedAfterVerification,
  parseBookingPostResponseBody,
  processInvalidBookingPostResponse,
  registerBookingPostOwnership
} from '../../src/api/booking-cleanup';
import { BookingDataFactory } from '../../src/test-data/booking.factory';

interface ApiHarness {
  apiClient: ApiClient;
  close: () => Promise<void>;
  wasDisposed: () => boolean;
  setDisposeError: (shouldThrow: boolean) => void;
}

async function createApiHarness(
  handler: (request: IncomingMessage, response: ServerResponse) => void
): Promise<ApiHarness> {

  const server = createServer(handler);

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();

  if (!address || typeof address === 'string') {
    throw new Error('The local API test server did not expose a TCP address.');
  }

  const apiClient = new ApiClient();
  await apiClient.initialize(`http://127.0.0.1:${address.port}`);

  let disposed = false;
  let disposeError = false;
  const dispose = apiClient.dispose.bind(apiClient);

  apiClient.dispose = async () => {
    disposed = true;
    await dispose();

    if (disposeError) {
      throw new Error('Test disposal failure.');
    }
  };

  return {
    apiClient,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    },
    wasDisposed: () => disposed,
    setDisposeError: (shouldThrow) => {
      disposeError = shouldThrow;
    }
  };

}

function respond(response: ServerResponse, status: number): void {

  response.writeHead(status);
  response.end();

}

test.describe('scenario-owned booking cleanup', () => {

  test('tracks only matching creation responses and reports uncertain POST outcomes', () => {

    const firstBooking = BookingDataFactory.createUnique('cleanup-first');
    const secondBooking = BookingDataFactory.createUnique('cleanup-second');
    const ownedBookingIds = new Set<number>();

    expect(registerBookingPostOwnership(
      { bookingid: 41, booking: firstBooking },
      firstBooking,
      ownedBookingIds
    )).toEqual({
      bookingId: 41,
      possibleOrphan: false
    });

    expect(registerBookingPostOwnership(
      { bookingid: 42, booking: secondBooking },
      secondBooking,
      ownedBookingIds
    )).toEqual({
      bookingId: 42,
      possibleOrphan: false
    });

    const mismatchedBooking = {
      ...firstBooking,
      firstname: 'not-the-scenario-booking'
    };

    expect(registerBookingPostOwnership(
      { bookingid: 99, booking: mismatchedBooking },
      firstBooking,
      ownedBookingIds
    )).toEqual({
      possibleOrphan: true
    });

    const unexpectedId = registerBookingPostOwnership(
      { bookingid: 999 },
      undefined,
      ownedBookingIds
    );

    expect(unexpectedId).toEqual({ possibleOrphan: true });
    expect(ownedBookingIds).toEqual(new Set([41, 42]));

    const malformedBody = parseBookingPostResponseBody('<not-json>');
    expect(malformedBody).toBeUndefined();
    expect(registerBookingPostOwnership(
      malformedBody,
      undefined,
      ownedBookingIds
    )).toEqual({ possibleOrphan: true });
    expect(ownedBookingIds).toEqual(new Set([41, 42]));

  });

  test('reports possible orphans for expected 500 responses without tracking IDs', () => {

    const responseBodies = [
      parseBookingPostResponseBody('{}'),
      parseBookingPostResponseBody(''),
      parseBookingPostResponseBody('Internal Server Error')
    ];

    for (const responseBody of responseBodies) {
      const ownedBookingIds = new Set<number>();

      expect(registerBookingPostOwnership(
        responseBody,
        undefined,
        ownedBookingIds
      )).toEqual({ possibleOrphan: true });
      expect(ownedBookingIds.size).toBe(0);
    }

  });

  test('accepts only the exact opted-in local validation rejection marker', () => {

    const validHeaders = {
      'x-restful-booker-error': 'INVALID_BOOKING',
      'content-type': 'text/plain; charset=utf-8'
    };

    expect(isSafeLocalValidationRejection(
      true,
      500,
      validHeaders,
      'Internal Server Error'
    )).toBe(true);

    expect(isSafeLocalValidationRejection(
      false,
      500,
      validHeaders,
      'Internal Server Error'
    )).toBe(false);
    expect(isSafeLocalValidationRejection(
      true,
      500,
      { 'content-type': validHeaders['content-type'] },
      'Internal Server Error'
    )).toBe(false);
    expect(isSafeLocalValidationRejection(
      true,
      500,
      { ...validHeaders, 'x-restful-booker-error': 'OTHER_ERROR' },
      'Internal Server Error'
    )).toBe(false);
    expect(isSafeLocalValidationRejection(
      true,
      400,
      validHeaders,
      'Internal Server Error'
    )).toBe(false);
    expect(isSafeLocalValidationRejection(
      true,
      500,
      validHeaders,
      'Internal Server Error\n'
    )).toBe(false);
    expect(isSafeLocalValidationRejection(
      true,
      500,
      { ...validHeaders, 'content-type': 'application/json' },
      'Internal Server Error'
    )).toBe(false);

  });

  test('safe validation rejection skips ownership and orphan handling, then disposes without booking cleanup', async () => {

    const calls: string[] = [];
    const ownedBookingIds = new Set<number>();
    const deferredOrphanRiskErrors: Error[] = [];
    const responseText = 'Internal Server Error';
    const responseBody = parseBookingPostResponseBody(responseText);
    let ownershipHandlingStarted = false;
    const apiClient = {
      deleteBooking: async () => {
        calls.push('DELETE');
        throw new Error('Unexpected DELETE request.');
      },
      getBooking: async () => {
        calls.push('GET');
        throw new Error('Unexpected GET request.');
      },
      dispose: async () => {
        calls.push('dispose');
      }
    };

    const classifiedAsSafe = processInvalidBookingPostResponse(
      true,
      500,
      {
        'x-restful-booker-error': 'INVALID_BOOKING',
        'content-type': 'text/plain; charset=utf-8'
      },
      responseText,
      () => {
        ownershipHandlingStarted = true;
        const ownership = registerBookingPostOwnership(
          responseBody,
          undefined,
          ownedBookingIds
        );
        deferBookingPostOrphanRisk(
          ownership,
          500,
          deferredOrphanRiskErrors
        );
      }
    );

    expect(classifiedAsSafe).toBe(true);
    expect(ownershipHandlingStarted).toBe(false);
    expect(ownedBookingIds.size).toBe(0);
    expect(deferredOrphanRiskErrors).toEqual([]);

    await cleanupOwnedBookingsAndDispose(
      apiClient,
      ownedBookingIds,
      async () => {
        throw new Error('Authentication should not be requested.');
      }
    );

    expect(calls).toEqual(['dispose']);

  });

  test('runs invalid POST assertions before surfacing deferred orphan risk', async () => {

    const requests: string[] = [];
    const harness = await createApiHarness((request, response) => {
      requests.push(`${request.method} ${request.url}`);

      if (request.method === 'POST' && request.url === '/booking') {
        response.writeHead(500, { 'Content-Type': 'application/json' });
        response.end('{"bookingid":902}');
        return;
      }

      respond(response, request.method === 'DELETE' ? 201 : 404);
    });

    try {
      const ownedBookingIds = new Set<number>();
      const deferredOrphanRiskErrors: Error[] = [];
      const confirmedBooking = BookingDataFactory.createUnique('owned-before-orphan');
      registerBookingPostOwnership(
        { bookingid: 101, booking: confirmedBooking },
        confirmedBooking,
        ownedBookingIds
      );
      const response = await harness.apiClient.createBookingWithInvalidData({});
      const responseBody = parseBookingPostResponseBody(await response.text());
      const ownership = registerBookingPostOwnership(
        responseBody,
        undefined,
        ownedBookingIds
      );

      deferBookingPostOrphanRisk(
        ownership,
        response.status(),
        deferredOrphanRiskErrors
      );

      let statusAssertionCompleted = false;
      expect(response.status()).toBe(500);
      statusAssertionCompleted = true;

      await cleanupOwnedBookingsAndDispose(
        harness.apiClient,
        ownedBookingIds,
        async () => 'cleanup-test-token'
      );

      let surfacedError: unknown;
      try {
        throw combineScenarioAndCleanupErrors(
          undefined,
          deferredOrphanRiskErrors,
          []
        );
      } catch (error) {
        surfacedError = error;
      }

      expect(statusAssertionCompleted).toBe(true);
      expect(surfacedError).toBeInstanceOf(AggregateError);
      expect((surfacedError as AggregateError).errors).toEqual(
        deferredOrphanRiskErrors
      );
      expect(ownedBookingIds).toEqual(new Set([101]));
      expect(requests).toEqual([
        'POST /booking',
        'DELETE /booking/101',
        'GET /booking/101'
      ]);
      expect(requests).not.toContain('DELETE /booking/902');
      expect(harness.wasDisposed()).toBe(true);
    } finally {
      await harness.close();
    }

  });

  test('marks explicit deletion complete only after successful DELETE and GET 404', () => {

    const ownedBookingIds = new Set([51]);
    const cleanedBookingIds = new Set<number>();

    markOwnedBookingCleanedAfterVerification(
      51,
      201,
      200,
      ownedBookingIds,
      cleanedBookingIds
    );
    expect(cleanedBookingIds.size).toBe(0);

    markOwnedBookingCleanedAfterVerification(
      51,
      500,
      404,
      ownedBookingIds,
      cleanedBookingIds
    );
    expect(cleanedBookingIds.size).toBe(0);

    markOwnedBookingCleanedAfterVerification(
      999,
      201,
      404,
      ownedBookingIds,
      cleanedBookingIds
    );
    expect(cleanedBookingIds.size).toBe(0);

    markOwnedBookingCleanedAfterVerification(
      51,
      201,
      404,
      ownedBookingIds,
      cleanedBookingIds
    );
    expect(cleanedBookingIds).toEqual(new Set([51]));

  });

  test('deletes and verifies every owned ID without touching unrelated IDs', async () => {

    const requests: Array<{
      method: string | undefined;
      url: string | undefined;
      cookie: string;
    }> = [];
    const harness = await createApiHarness((request, response) => {
      requests.push({
        method: request.method,
        url: request.url,
        cookie: request.headers.cookie ?? ''
      });
      respond(response, request.method === 'DELETE' ? 201 : 404);
    });

    try {
      const firstBooking = BookingDataFactory.createUnique('owned-first');
      const secondBooking = BookingDataFactory.createUnique('owned-second');
      const ownedBookingIds = new Set<number>();

      registerBookingPostOwnership(
        { bookingid: 11, booking: firstBooking },
        firstBooking,
        ownedBookingIds
      );
      registerBookingPostOwnership(
        { bookingid: 22, booking: secondBooking },
        secondBooking,
        ownedBookingIds
      );
      registerBookingPostOwnership(
        {
          bookingid: 33,
          booking: {
            ...firstBooking,
            firstname: 'unrelated-booking'
          }
        },
        firstBooking,
        ownedBookingIds
      );

      await cleanupOwnedBookingsAndDispose(
        harness.apiClient,
        ownedBookingIds,
        async () => 'cleanup-test-token'
      );

      expect(requests).toEqual([
        {
          method: 'DELETE',
          url: '/booking/11',
          cookie: 'token=cleanup-test-token'
        },
        {
          method: 'GET',
          url: '/booking/11',
          cookie: ''
        },
        {
          method: 'DELETE',
          url: '/booking/22',
          cookie: 'token=cleanup-test-token'
        },
        {
          method: 'GET',
          url: '/booking/22',
          cookie: ''
        }
      ]);
      expect(harness.wasDisposed()).toBe(true);
    } finally {
      await harness.close();
    }

  });

  test('continues through cleanup failures, verifies every ID, and still disposes', async () => {

    const requests: Array<{ method: string | undefined; url: string | undefined }> = [];
    const harness = await createApiHarness((request, response) => {
      requests.push({ method: request.method, url: request.url });
      const bookingId = Number(request.url?.split('/').pop());

      if (
        (request.method === 'DELETE' && bookingId === 33) ||
        (request.method === 'GET' && bookingId === 44)
      ) {
        request.socket.destroy();
        return;
      }

      if (request.method === 'DELETE') {
        respond(response, bookingId === 11 ? 500 : 201);
        return;
      }

      respond(response, bookingId === 22 ? 200 : 404);
    });

    harness.setDisposeError(true);

    try {
      let cleanupError: unknown;

      try {
        await cleanupOwnedBookingsAndDispose(
          harness.apiClient,
          new Set([11, 22, 33, 44]),
          async () => 'cleanup-test-token'
        );
      } catch (error) {
        cleanupError = error;
      }

      expect(cleanupError).toBeInstanceOf(AggregateError);

      if (!(cleanupError instanceof AggregateError)) {
        throw new Error('Expected cleanup to aggregate operation failures.');
      }

      const failureMessages = cleanupError.errors
        .map((error) => error instanceof Error ? error.message : String(error))
        .join('\n');

      expect(failureMessages).toContain('booking 11 returned 500');
      expect(failureMessages).toContain('booking 22 returned 200');
      expect(failureMessages).toContain('Deleting scenario-owned booking 33 failed');
      expect(failureMessages).toContain('Verifying deletion of scenario-owned booking 44 failed');
      expect(failureMessages).toContain('Disposing the API request context failed');
      expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
        'DELETE /booking/11',
        'GET /booking/11',
        'DELETE /booking/22',
        'GET /booking/22',
        'DELETE /booking/33',
        'GET /booking/33',
        'DELETE /booking/44',
        'GET /booking/44'
      ]);
      expect(harness.wasDisposed()).toBe(true);
    } finally {
      await harness.close();
    }

  });

  test('skips booking requests after authentication failure and preserves disposal errors', async () => {

    const requests: string[] = [];
    const harness = await createApiHarness((request, response) => {
      requests.push(`${request.method} ${request.url}`);
      respond(response, 500);
    });

    harness.setDisposeError(true);

    try {
      let cleanupError: unknown;

      try {
        await cleanupOwnedBookingsAndDispose(
          harness.apiClient,
          new Set([61, 62]),
          async () => {
            throw new Error('Token unavailable.');
          }
        );
      } catch (error) {
        cleanupError = error;
      }

      expect(cleanupError).toBeInstanceOf(AggregateError);

      if (!(cleanupError instanceof AggregateError)) {
        throw new Error('Expected authentication and disposal failures.');
      }

      const failureMessages = cleanupError.errors
        .map((error) => error instanceof Error ? error.message : String(error))
        .join('\n');

      expect(failureMessages).toContain(
        'Authentication failed while cleaning up scenario-owned bookings.'
      );
      expect(failureMessages).toContain(
        'Disposing the API request context failed after booking cleanup.'
      );
      expect(requests).toEqual([]);
      expect(harness.wasDisposed()).toBe(true);
    } finally {
      await harness.close();
    }

  });

  test('preserves scenario, orphan-risk, and cleanup errors independently', () => {

    const scenarioError = new Error('Original scenario failure.');
    const orphanRiskError = new Error('Possible orphan booking.');
    const cleanupError = new AggregateError(
      [new Error('DELETE failed.')],
      'Cleanup failed.'
    );
    const combinedError = combineScenarioAndCleanupErrors(
      scenarioError,
      [orphanRiskError],
      [cleanupError]
    );

    expect(combinedError.errors).toEqual([
      scenarioError,
      orphanRiskError,
      cleanupError
    ]);

  });

  test('surfaces an orphan risk without scenario or cleanup errors', () => {

    const orphanRiskError = new Error('Possible orphan booking.');

    expect(combineScenarioAndCleanupErrors(
      undefined,
      [orphanRiskError],
      []
    ).errors).toEqual([orphanRiskError]);

  });

});
