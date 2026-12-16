
import {
  World,
  IWorldOptions,
  setWorldConstructor
} from '@cucumber/cucumber';

import {
  Browser,
  BrowserContext,
  Page,
  APIResponse
} from 'playwright';
import { ApiClient } from '../api/ApiClient';
import { BookingData } from '../api/types';

export class CustomWorld extends World {

  browser?: Browser;
  context?: BrowserContext;
  page?: Page;
  tracingStarted = false;
  apiClient?: ApiClient;
  apiResponse?: APIResponse;
  apiResponseBody?: unknown;
  bookingId?: number;
  ownedBookingIds = new Set<number>();
  cleanedBookingIds = new Set<number>();
  bookingData?: BookingData;
  authToken?: string;
  updatedBookingData?: BookingData;
  bookingDeleteSucceeded = false;
  scenarioError?: unknown;
  deferredOrphanRiskErrors: Error[] = [];

  constructor(options: IWorldOptions) {
    super(options);
  }

  requirePage(): Page {
    if (!this.page) {
      throw new Error('Browser page is not initialized for this scenario.');
    }
    return this.page;
  }
}

setWorldConstructor(CustomWorld);
