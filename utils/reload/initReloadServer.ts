import { WebSocket, WebSocketServer } from 'ws';
import chokidar from 'chokidar';
import { isExtensionOrigin, LOCAL_RELOAD_SOCKET_PORT, LOCAL_RELOAD_SOCKET_URL } from './constant';
import MessageInterpreter from './interpreter';
import { debounce } from './utils';

const clientsThatNeedToUpdate: Set<WebSocket> = new Set();
let needToForceReload = false;

function initReloadServer() {
  const wss = new WebSocketServer({ port: LOCAL_RELOAD_SOCKET_PORT });

  wss.on('listening', () => console.log(`[HRS] Server listening at ${LOCAL_RELOAD_SOCKET_URL}`));

  wss.on('connection', (ws, request) => {
    // Any website the developer has open can reach localhost; only the extension may drive reloads.
    if (!isExtensionOrigin(request.headers.origin)) {
      ws.close(1008, 'origin not allowed');
      return;
    }
    clientsThatNeedToUpdate.add(ws);

    ws.addEventListener('close', () => clientsThatNeedToUpdate.delete(ws));
    ws.on('message', (data, isBinary) => {
      if (isBinary) return;

      const message = MessageInterpreter.receive(data.toString());

      if (message.type === 'done_update') {
        ws.close();
      }
      if (message.type === 'build_complete') {
        clientsThatNeedToUpdate.forEach((ws: WebSocket) => ws.send(MessageInterpreter.send({ type: 'do_update' })));
        if (needToForceReload) {
          needToForceReload = false;
          clientsThatNeedToUpdate.forEach((ws: WebSocket) =>
            ws.send(MessageInterpreter.send({ type: 'force_reload' })),
          );
        }
      }
    });
  });
}

/** CHECK:: src file was updated **/
const debounceSrc = debounce(function (path: string) {
  // Normalize path on Windows
  const pathConverted = path.replace(/\\/g, '/');
  clientsThatNeedToUpdate.forEach((ws: WebSocket) =>
    ws.send(MessageInterpreter.send({ type: 'wait_update', path: pathConverted })),
  );
}, 100);
chokidar.watch('src', { ignorePermissionErrors: true }).on('all', (_, path) => debounceSrc(path));

/** CHECK:: manifest.js was updated **/
chokidar.watch('manifest.js', { ignorePermissionErrors: true }).on('all', () => {
  needToForceReload = true;
});

initReloadServer();
