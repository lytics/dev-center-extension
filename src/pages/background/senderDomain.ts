/**
 * The hostname of the web page a runtime message came from.
 *
 * Taken from the sender's tab, never from the message, so a content script can only report on its own page.
 * Undefined for senders without a web page (extension pages, the service worker) and for tabs whose URL the
 * extension can't see.
 *
 * @param sender - The sender passed to a chrome.runtime.onMessage listener
 * @returns The page's hostname, or undefined
 */
export const getSenderDomain = (sender: chrome.runtime.MessageSender): string | undefined => {
  const url = sender.tab?.url;
  if (!url) {
    return undefined;
  }

  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === 'http:' || protocol === 'https:') && hostname ? hostname : undefined;
  } catch {
    return undefined;
  }
};

/**
 * A detection confidence from a message, kept between 0 and 1, with a default when it's missing or not a number.
 */
export const toConfidence = (value: unknown, fallback = 0.8): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : fallback;
