import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';
import { ApiClient, JsonPayload } from '../../src/api/ApiClient';
import { BookingDataFactory } from '../../src/test-data/booking.factory';

type BookingMethod = 'PUT' | 'PATCH' | 'DELETE';
type RawBookingMethod = 'POST' | 'PUT' | 'PATCH';

interface CapturedRawRequest {
  method: string | undefined;
  url: string | undefined;
  body: unknown;
  contentType: string | undefined;
  cookie: string;
}

async function getRequestCookie(
  method: BookingMethod,
  token?: string
): Promise<string> {

  let receivedCookie = '';
  const server = createServer((request, response) => {
    if (request.method === 'POST' && request.url === '/booking') {
      response.setHeader('Set-Cookie', 'token=stored-test-cookie; Path=/');
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end('{}');
      return;
    }

    receivedCookie = request.headers.cookie ?? '';
    response.writeHead(204);
    response.end();
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();

  if (!address || typeof address === 'string') {
    throw new Error('The local API test server did not expose a TCP address.');
  }

  const apiClient = new ApiClient();

  try {
    await apiClient.initialize(`http://127.0.0.1:${address.port}`);

    const seedResponse = await apiClient.createBooking(
      BookingDataFactory.create()
    );
    expect(seedResponse.status()).toBe(200);
    await seedResponse.dispose();

    const requestResponse = method === 'PUT'
      ? await apiClient.updateBooking(
          1,
          BookingDataFactory.create(),
          token
        )
      : method === 'PATCH'
        ? await apiClient.patchBooking(1, { firstname: 'Patch test' }, token)
        : await apiClient.deleteBooking(1, token);

    expect(requestResponse.status()).toBe(204);
    await requestResponse.dispose();

    return receivedCookie;
  } finally {
    await apiClient.dispose();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }

}

async function getRawRequest(
  method: RawBookingMethod,
  payload: JsonPayload,
  token?: string
): Promise<CapturedRawRequest> {

  let bookingPostCount = 0;
  let receivedBody = '';
  let capturedRequest: Omit<CapturedRawRequest, 'body'> | undefined;

  const server = createServer((request, response) => {
    if (request.method === 'POST' && request.url === '/booking') {
      bookingPostCount += 1;

      if (bookingPostCount === 1) {
        response.setHeader('Set-Cookie', 'token=stored-test-cookie; Path=/');
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end('{}');
        return;
      }
    }

    const bodyChunks: Buffer[] = [];
    request.on('data', (chunk: Buffer | string) => {
      bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    request.on('end', () => {
      receivedBody = Buffer.concat(bodyChunks).toString('utf8');
      capturedRequest = {
        method: request.method,
        url: request.url,
        contentType: request.headers['content-type'],
        cookie: request.headers.cookie ?? ''
      };
      response.writeHead(204);
      response.end();
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();

  if (!address || typeof address === 'string') {
    throw new Error('The local API test server did not expose a TCP address.');
  }

  const apiClient = new ApiClient();

  try {
    await apiClient.initialize(`http://127.0.0.1:${address.port}`);

    const seedResponse = await apiClient.createBooking(
      BookingDataFactory.create()
    );
    expect(seedResponse.status()).toBe(200);
    await seedResponse.dispose();

    const requestResponse = method === 'POST'
      ? await apiClient.createBookingWithRawPayload(payload)
      : method === 'PUT'
        ? await apiClient.updateBookingWithRawPayload(42, payload, token)
        : await apiClient.patchBookingWithRawPayload(42, payload, token);

    expect(requestResponse.status()).toBe(204);
    await requestResponse.dispose();

    if (!capturedRequest) {
      throw new Error('The local API test server did not capture the raw request.');
    }

    let parsedBody: unknown;

    try {
      parsedBody = JSON.parse(receivedBody);
    } catch (error) {
      throw new Error('The raw request body was not valid JSON.', { cause: error });
    }

    return {
      ...capturedRequest,
      body: parsedBody
    };
  } finally {
    await apiClient.dispose();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }

}

for (const method of ['PUT', 'PATCH', 'DELETE'] as const) {
  test(`${method} without a token does not send stored cookies`, async () => {
    expect(await getRequestCookie(method)).toBe('');
  });

  test(`${method} with an invalid token sends only that token`, async () => {
    expect(await getRequestCookie(method, 'invalid-test-token')).toBe(
      'token=invalid-test-token'
    );
  });

  test(`${method} with a token preserves authenticated behavior`, async () => {
    expect(await getRequestCookie(method, 'explicit-test-token')).toBe(
      'token=explicit-test-token'
    );
  });
}

const rawPayloadCases: Array<{
  method: RawBookingMethod;
  payload: JsonPayload;
  token?: string;
  url: string;
}> = [
  {
    method: 'POST',
    payload: {
      firstname: 42,
      bookingdates: {
        checkin: null
      }
    },
    url: '/booking'
  },
  {
    method: 'PUT',
    payload: {
      firstname: false,
      bookingdates: 'malformed'
    },
    token: 'raw-put-token',
    url: '/booking/42'
  },
  {
    method: 'PATCH',
    payload: {
      totalprice: 'not-a-number',
      bookingdates: {
        checkout: []
      }
    },
    token: 'raw-patch-token',
    url: '/booking/42'
  },
  {
    method: 'POST',
    payload: null,
    url: '/booking'
  }
];

for (const [caseIndex, { method, payload, token, url }] of rawPayloadCases.entries()) {
  test(`${method} raw payload case ${caseIndex + 1} is forwarded unchanged`, async () => {
    const capturedRequest = await getRawRequest(method, payload, token);

    expect(capturedRequest.method).toBe(method);
    expect(capturedRequest.url).toBe(url);
    expect(capturedRequest.body).toEqual(payload);
    expect(capturedRequest.contentType).toContain('application/json');

    if (method === 'PUT' || method === 'PATCH') {
      expect(capturedRequest.cookie).toBe(`token=${token}`);
    }
  });
}

for (const method of ['PUT', 'PATCH'] as const) {
  test(`${method} raw request without a token does not send stored cookies`, async () => {
    const capturedRequest = await getRawRequest(
      method,
      { firstname: 'raw payload' }
    );

    expect(capturedRequest.cookie).toBe('');
  });
}
