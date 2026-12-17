import * as Sentry from "@sentry/nextjs";

// Inlined at build time. Unset => Sentry is never initialised in the browser.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    // v11 replaced sendDefaultPii with dataCollection (mostly ON by default);
    // switch every personal category off, same as the server side.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      databaseQueryData: false,
    },
  });
}

export const onRouterTransitionStart = dsn
  ? Sentry.captureRouterTransitionStart
  : () => {};
