export interface UiTestConfig {
  baseUrl: string;
}

export interface RestfulBookerCredentials {
  username: string;
  password: string;
}

export interface RestfulBookerConfig extends RestfulBookerCredentials {
  baseUrl: string;
}

function getBaseUrl(environmentVariable: string, defaultValue: string): string {

  const configuredValue = process.env[environmentVariable]?.trim();
  const value = configuredValue || defaultValue;
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${environmentVariable} must be a valid absolute URL.`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${environmentVariable} must use http or https.`);
  }

  if (url.username || url.password) {
    throw new Error(`${environmentVariable} must not include credentials.`);
  }

  return url.toString();

}

function getRequiredEnvironmentVariable(name: string): string {

  const value = process.env[name];

  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}.`);
  }

  return value;

}

export function getUiTestConfig(): UiTestConfig {

  return {
    baseUrl: getBaseUrl(
      'SAUCEDEMO_BASE_URL',
      'https://www.saucedemo.com/'
    )
  };

}

export function getRestfulBookerCredentials(): RestfulBookerCredentials {

  return {
    username: getRequiredEnvironmentVariable('RESTFUL_BOOKER_USERNAME').trim(),
    password: getRequiredEnvironmentVariable('RESTFUL_BOOKER_PASSWORD')
  };

}

export function getRestfulBookerConfig(): RestfulBookerConfig {

  return {
    baseUrl: getBaseUrl(
      'RESTFUL_BOOKER_BASE_URL',
      'https://restful-booker.herokuapp.com/'
    ),
    ...getRestfulBookerCredentials()
  };

}
