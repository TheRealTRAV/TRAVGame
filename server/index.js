import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DEFAULT_DIST_DIR = resolve(process.env.DIST_DIR || join(__dirname, '..', 'dist'));
const DEFAULT_PORT = Number(process.env.PORT || 3000);
const MAX_MESSAGE_BYTES = 16 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json'
};

function sendJson(res, status, body, headOnly = false) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store'
  });
  res.end(headOnly ? undefined : payload);
}

function resolveStaticFile(distDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const rel = decoded.replace(/^[/\\]+/, '');
  const candidate = resolve(distDir, rel || 'index.html');
  if (candidate !== distDir && !candidate.startsWith(distDir + sep)) {
    return null;
  }
  return candidate;
}

function isFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

export function createApp({ distDir = DEFAULT_DIST_DIR } = {}) {
  const server = createServer((req, res) => {
    const headOnly = req.method === 'HEAD';
    let url;
    try {
      url = new URL(req.url || '/', 'http://localhost');
    } catch {
      return sendJson(res, 400, { error: 'bad_request' });
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (url.pathname === '/health') {
        return sendJson(
          res,
          200,
          {
            ok: true,
            service: 'travgame-server',
            uptimeSeconds: Math.round(process.uptime())
          },
          headOnly
        );
      }

      let filePath = resolveStaticFile(distDir, url.pathname);
      if (!filePath) {
        return sendJson(res, 403, { error: 'forbidden' }, headOnly);
      }

      if (!isFile(filePath) && !extname(filePath)) {
        // SPA fallback for extension-less routes.
        filePath = join(distDir, 'index.html');
      }

      if (!isFile(filePath)) {
        return sendJson(res, 404, { error: 'not_found' }, headOnly);
      }

      const ext = extname(filePath).toLowerCase();
      res.writeHead(200, {
        'content-type': MIME_TYPES[ext] || 'application/octet-stream',
        'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable'
      });
      if (headOnly) {
        return res.end();
      }
      createReadStream(filePath).on('error', () => res.destroy()).pipe(res);
      return;
    }

    return sendJson(res, 405, { error: 'method_not_allowed' });
  });

  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: MAX_MESSAGE_BYTES
  });

  const broadcast = (message) => {
    const payload = JSON.stringify(message);
    for (const client of wss.clients) {
      if (client.readyState === client.OPEN) {
        client.send(payload);
      }
    }
  };

  wss.on('connection', (socket) => {
    socket.send(
      JSON.stringify({ type: 'welcome', clients: wss.clients.size })
    );

    socket.on('message', (data, isBinary) => {
      if (isBinary) {
        return socket.send(JSON.stringify({ type: 'error', error: 'text_only' }));
      }
      let message;
      try {
        message = JSON.parse(data.toString('utf8'));
      } catch {
        return socket.send(JSON.stringify({ type: 'error', error: 'invalid_json' }));
      }
      broadcast({ type: 'echo', payload: message, clients: wss.clients.size });
    });

    socket.on('error', () => {});
  });

  server.on('close', () => wss.close());
  return server;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const server = createApp();
  server.listen(DEFAULT_PORT, () => {
    console.log(
      `TRAVGame server listening on :${DEFAULT_PORT} (static: ${DEFAULT_DIST_DIR}, exists: ${existsSync(DEFAULT_DIST_DIR)})`
    );
  });
}
