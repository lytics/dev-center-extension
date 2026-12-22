import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

interface MockJstag {
  config: Record<string, unknown>;
  isLoaded?: boolean;
  call?: (event: string, cb: (...args: unknown[]) => void) => void;
  getid?: (cb: (id: string) => void) => void;
}

const testWindow = window as unknown as { jstag?: MockJstag; TagLink?: unknown };

const loadTagLink = async (): Promise<void> => {
  vi.resetModules();
  delete testWindow.TagLink;
  await import('./tagLink.js');
};

describe('tagLink', () => {
  let configEvents: string[];
  const onConfig = (event: Event) => configEvents.push((event as CustomEvent).detail.data);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    configEvents = [];
    document.addEventListener('config', onConfig);
  });

  afterEach(() => {
    document.removeEventListener('config', onConfig);
    delete testWindow.jstag;
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('emits config when the tag loads late and entityReady never fires (entity preload disabled)', async () => {
    // The page assigns a placeholder with no call() before the tag script loads.
    testWindow.jstag = { config: {} };
    await loadTagLink();

    await vi.advanceTimersByTimeAsync(6000);
    expect(configEvents).toHaveLength(0);

    // Tag loads ~7s in, with entity.preload disabled: entityReady callbacks are never invoked.
    testWindow.jstag = {
      config: { cid: ['abc123'], entity: { preload: false } },
      isLoaded: true,
      call: vi.fn(),
      getid: vi.fn(),
    };

    await vi.advanceTimersByTimeAsync(4000);
    expect(configEvents).toHaveLength(1);
    expect(JSON.parse(configEvents[0])).toEqual({ cid: ['abc123'], entity: { preload: false } });
  });

  test('waits for the tag to finish loading before emitting config', async () => {
    const jstag: MockJstag = { config: { cid: ['snippet'] }, isLoaded: false, call: vi.fn() };
    testWindow.jstag = jstag;
    await loadTagLink();

    expect(configEvents).toHaveLength(0);

    jstag.config = { cid: ['resolved'] };
    jstag.isLoaded = true;
    await vi.advanceTimersByTimeAsync(500);

    expect(configEvents).toHaveLength(1);
    expect(JSON.parse(configEvents[0])).toEqual({ cid: ['resolved'] });
  });

  test('answers jstag status requests from the content script', async () => {
    testWindow.jstag = { config: {}, isLoaded: true, call: vi.fn(), getid: vi.fn() };
    await loadTagLink();
    const postMessage = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined);

    const fromPage = { source: window, origin: window.origin };

    window.dispatchEvent(
      new MessageEvent('message', { data: { action: 'getJstagStatus', requestId: 'req-1' }, ...fromPage }),
    );
    expect(postMessage).toHaveBeenCalledWith({ action: 'jstagStatus', requestId: 'req-1', available: true }, '/');

    testWindow.jstag = { config: {} };
    window.dispatchEvent(
      new MessageEvent('message', { data: { action: 'getJstagStatus', requestId: 'req-2' }, ...fromPage }),
    );
    expect(postMessage).toHaveBeenCalledWith({ action: 'jstagStatus', requestId: 'req-2', available: false }, '/');
  });

  test('answers on pages with an opaque origin, such as file:// and sandboxed ones', async () => {
    vi.stubGlobal('origin', 'null');
    testWindow.jstag = { config: {}, isLoaded: true, call: vi.fn(), getid: vi.fn() };
    await loadTagLink();
    const postMessage = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined);

    const data = { action: 'getJstagStatus', requestId: 'req-1' };
    window.dispatchEvent(new MessageEvent('message', { data, source: window, origin: 'null' }));
    expect(postMessage).toHaveBeenCalledWith({ action: 'jstagStatus', requestId: 'req-1', available: true }, '/');
  });

  test('ignores requests from another origin or another window', async () => {
    testWindow.jstag = { config: {}, isLoaded: true, call: vi.fn(), getid: vi.fn() };
    await loadTagLink();
    const postMessage = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined);
    const data = { action: 'getJstagStatus', requestId: 'req-1' };

    window.dispatchEvent(new MessageEvent('message', { data, source: window, origin: 'https://evil.example' }));
    window.dispatchEvent(new MessageEvent('message', { data, source: null, origin: window.origin }));
    expect(postMessage).not.toHaveBeenCalled();
  });

  test('falls back to entityReady for tags without an isLoaded flag', async () => {
    let entityReadyCallbacks: Array<() => void> = [];
    testWindow.jstag = {
      config: { cid: ['legacy'] },
      call: vi.fn((event: string, cb: () => void) => {
        if (event === 'entityReady') entityReadyCallbacks.push(cb);
      }),
      getid: vi.fn(),
    };
    await loadTagLink();

    await vi.advanceTimersByTimeAsync(10000);
    expect(configEvents).toHaveLength(0);

    const callbacks = entityReadyCallbacks;
    entityReadyCallbacks = [];
    callbacks.forEach(cb => cb());

    expect(configEvents).toHaveLength(1);
  });

  test("sends the visitor's profile even though the tag's entity is a class instance", async () => {
    // jstag hands entityReady an instance of its own Entity class, not an object literal
    class Entity {
      data: Record<string, unknown>;
      constructor(data: Record<string, unknown>) {
        this.data = data;
      }
      describe(): string {
        return 'entity';
      }
    }
    const entity = new Entity({
      user: {
        email_domain: 'example.com',
        segments: ['all', 'known_users'],
        _modified: new Date('2026-06-01T00:00:00Z'),
      },
      experiences: [],
      anchor: document.createElement('div'),
    });
    testWindow.jstag = {
      config: { cid: ['abc123'] },
      isLoaded: true,
      call: vi.fn((event: string, cb: (value: unknown) => void) => {
        if (event === 'entityReady') cb(entity);
      }),
      getid: vi.fn((cb: (id: string) => void) => cb('uid-1')),
    };
    const entityEvents: string[] = [];
    const onEntity = (event: Event) => entityEvents.push((event as CustomEvent).detail.data);
    document.addEventListener('entity', onEntity);

    try {
      await loadTagLink();
      await vi.advanceTimersByTimeAsync(0);
    } finally {
      document.removeEventListener('entity', onEntity);
    }

    expect(entityEvents).toHaveLength(1);
    expect(JSON.parse(entityEvents[0])).toEqual({
      data: {
        user: { email_domain: 'example.com', segments: ['all', 'known_users'], _modified: '2026-06-01T00:00:00.000Z' },
        experiences: [],
        // DOM nodes are still left out
        _uid: 'uid-1',
      },
    });
  });
});
