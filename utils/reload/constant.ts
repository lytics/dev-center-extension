export const LOCAL_RELOAD_SOCKET_PORT = 8081;
export const LOCAL_RELOAD_SOCKET_URL = `ws://localhost:${LOCAL_RELOAD_SOCKET_PORT}`;
export const LOCAL_RELOAD_SOCKET_ORIGIN = new URL(LOCAL_RELOAD_SOCKET_URL).origin;

/** The reload clients run in the extension's background and pages, never in a website. */
export const isExtensionOrigin = (origin: string | undefined): boolean =>
  origin?.startsWith('chrome-extension://') ?? false;
