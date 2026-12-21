import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCAL_RELOAD_SOCKET_URL } from './constant';
import initReloadClient from './initReloadClient';

class FakeSocket extends EventTarget {
  static last: FakeSocket;
  onclose: (() => void) | null = null;
  constructor(public url: string) {
    super();
    FakeSocket.last = this;
  }
  send() {}
}

const deliver = (origin: string, message: object) =>
  FakeSocket.last.dispatchEvent(new MessageEvent('message', { origin, data: JSON.stringify(message) }));

describe('initReloadClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('updates on messages from the reload server and ignores any other origin', () => {
    vi.stubGlobal('WebSocket', FakeSocket);
    const onUpdate = vi.fn();
    initReloadClient({ watchPath: 'src/pages', onUpdate });

    deliver('https://evil.example', { type: 'wait_update', path: 'src/pages/x.ts' });
    deliver('https://evil.example', { type: 'do_update' });
    expect(onUpdate).not.toHaveBeenCalled();

    const server = new URL(LOCAL_RELOAD_SOCKET_URL).origin;
    deliver(server, { type: 'wait_update', path: 'src/pages/x.ts' });
    deliver(server, { type: 'do_update' });
    expect(onUpdate).toHaveBeenCalledOnce();
  });
});
