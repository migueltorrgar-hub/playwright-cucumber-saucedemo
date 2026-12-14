
import {
  Before,
  After,
  Status,
  setDefaultTimeout
} from '@cucumber/cucumber';

import { mkdir, readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { CustomWorld } from './world';

// Increase the default timeout to 30 seconds
setDefaultTimeout(30_000);

// Runs before each scenario
Before({ tags: 'not @api' }, async function (this: CustomWorld, { pickle }) {

  // Launch Chromium
  const browser = await chromium.launch({
    headless: true
  });
  this.browser = browser;

  // Create a new browser context
  const context = await browser.newContext();
  this.context = context;

  await context.tracing.start({
    title: pickle.name,
    screenshots: true,
    snapshots: true,
    sources: true
  });
  this.tracingStarted = true;

  // Open a new page
  this.page = await context.newPage();

});

// Runs after each scenario
After({ tags: 'not @api' }, async function (this: CustomWorld, { pickle, result }) {
  const failed =
    result?.status !== Status.PASSED &&
    result?.status !== Status.SKIPPED;
  const scenarioSlug = pickle.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'scenario';
  const evidencePrefix = `${scenarioSlug}-${pickle.id}`;
  const evidenceDirectory = resolve('test-results', 'failure-evidence');
  const evidenceErrors: unknown[] = [];
  const page = this.page;
  const context = this.context;

  try {
    if (failed && page) {
      try {
        await mkdir(evidenceDirectory, { recursive: true });

        const screenshotPath = join(evidenceDirectory, `${evidencePrefix}.png`);
        const screenshot = await page.screenshot({
          path: screenshotPath,
          fullPage: true
        });

        await this.attach(screenshot, {
          mediaType: 'image/png',
          fileName: `${evidencePrefix}.png`
        });
      } catch (error) {
        evidenceErrors.push(error);
      }
    }

    if (context && this.tracingStarted) {
      try {
        if (failed) {
          await mkdir(evidenceDirectory, { recursive: true });

          const tracePath = join(evidenceDirectory, `${evidencePrefix}.zip`);
          await context.tracing.stop({ path: tracePath });
          this.tracingStarted = false;

          await this.attach(await readFile(tracePath), {
            mediaType: 'application/zip',
            fileName: basename(tracePath)
          });
        } else {
          await context.tracing.stop();
          this.tracingStarted = false;
        }
      } catch (error) {
        evidenceErrors.push(error);
      }
    }
  } finally {
    try {
      if (context) {
        await context.close();
      }
    } finally {
      const browser = this.browser;
      if (browser) {
        await browser.close();
      }
    }
  }

  if (evidenceErrors.length === 1) {
    throw evidenceErrors[0];
  }

  if (evidenceErrors.length > 1) {
    throw new AggregateError(
      evidenceErrors,
      'Failed to capture or attach scenario evidence.'
    );
  }

});
