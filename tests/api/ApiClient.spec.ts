import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient';
import { BookingDataFactory } from '../../src/test-data/booking.factory';

type BookingMethod = 'PUT' | 'PATCH' | 'DELETE';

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
