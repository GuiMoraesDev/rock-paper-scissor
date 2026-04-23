import * as Sentry from "@sentry/nextjs";

type SentryAttributes = Record<string, string | number | boolean>;

export const sentryLogDebug = (
  message: string,
  attrs?: SentryAttributes,
): void => {
  Sentry.logger.debug(message, attrs);
};

export const sentryLogInfo = (
  message: string,
  attrs?: SentryAttributes,
): void => {
  Sentry.logger.info(message, attrs);
};

export const sentryLogWarn = (
  message: string,
  attrs?: SentryAttributes,
): void => {
  Sentry.logger.warn(message, attrs);
};

export const sentryLogError = (
  message: string,
  attrs?: SentryAttributes,
): void => {
  Sentry.logger.error(message, attrs);
};

export const sentryCaptureError = (
  error: unknown,
  extra?: Record<string, unknown>,
): void => {
  Sentry.captureException(error, extra ? { extra } : undefined);
};

export const sentryTrackAction = (
  action: string,
  attributes?: SentryAttributes,
): void => {
  Sentry.metrics.count(action, 1, attributes ? { attributes } : undefined);
};

export const sentryTrackMetric = (
  name: string,
  value: number,
  attributes?: SentryAttributes,
): void => {
  Sentry.metrics.distribution(
    name,
    value,
    attributes ? { attributes } : undefined,
  );
};
