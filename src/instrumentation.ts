import * as Sentry from "@sentry/nextjs";
import type { Instrumentation } from "next";

// Sentry is opt-in: with SENTRY_DSN unset nothing is initialised and no
// network calls are made.
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  if (
    process.env.NEXT_RUNTIME === "nodejs" ||
    process.env.NEXT_RUNTIME === "edge"
  ) {
    Sentry.init({
      dsn,
      tracesSampleRate: 0.1,
      // v11 replaced sendDefaultPii with dataCollection, whose categories
      // mostly default to ON. The contact forms carry visitors' personal
      // data, so switch every personal category off explicitly.
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        databaseQueryData: false,
      },
    });
  }
}

// No-op when Sentry was not initialised.
export const onRequestError: Instrumentation.onRequestError = (...args) => {
  if (!process.env.SENTRY_DSN) return;
  return Sentry.captureRequestError(...args);
};
