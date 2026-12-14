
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

  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  tracingStarted = false;
  apiClient?: ApiClient;
  apiResponse?: APIResponse;
  apiResponseBody?: unknown;
  bookingId?: number;
  bookingData?: BookingData;
  authToken?: string;
  updatedBookingData?: BookingData;
  bookingCreated = false;
  bookingDeleted = false;

  constructor(options: IWorldOptions) {
    super(options);
  }
}

setWorldConstructor(CustomWorld);
