import { vi } from 'vitest';

/** A minimal fetch Response carrying a JSON body. */
export const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    json: async () => body,
  }) as Response;

/** Stubs global fetch; each call answers with the next response, and the last one repeats. */
export const mockFetch = (...responses: Response[]) => {
  let call = 0;
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => responses[Math.min(call++, responses.length - 1)]);
};
