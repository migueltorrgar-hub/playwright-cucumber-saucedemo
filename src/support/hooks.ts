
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
Before(async function (this: CustomWorld, { pickle }) {

  // Launch Chromium
  this.browser = await chromium.launch({
    headless: true
  });

  // Create a new browser context
  this.context = await this.browser.newContext();

  await this.context.tracing.start({
    title: pickle.name,
    screenshots: true,
    snapshots: true,
    sources: true
  });
  this.tracingStarted = true;

  // Open a new page
  this.page = await this.context.newPage();

});

// Runs after each scenario
After(async function (this: CustomWorld, { pickle, result }) {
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

  try {
    if (failed && this.page) {
      try {
        await mkdir(evidenceDirectory, { recursive: true });

        const screenshotPath = join(evidenceDirectory, `${evidencePrefix}.png`);
        const screenshot = await this.page.screenshot({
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

    if (this.context && this.tracingStarted) {
      try {
        if (failed) {
          await mkdir(evidenceDirectory, { recursive: true });

          const tracePath = join(evidenceDirectory, `${evidencePrefix}.zip`);
          await this.context.tracing.stop({ path: tracePath });
          this.tracingStarted = false;

          await this.attach(await readFile(tracePath), {
            mediaType: 'application/zip',
            fileName: basename(tracePath)
          });
        } else {
          await this.context.tracing.stop();
          this.tracingStarted = false;
        }
      } catch (error) {
        evidenceErrors.push(error);
      }
    }
  } finally {
    try {
      if (this.context) {
        await this.context.close();
      }
    } finally {
      if (this.browser) {
        await this.browser.close();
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
