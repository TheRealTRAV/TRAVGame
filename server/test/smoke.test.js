import assert from 'node:assert/strict';
import { test } from 'node:test';
import WebSocket from 'ws';
import { createApp } from '../index.js';

function openSocket(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const queue = [];
    const waiters = [];

    socket.on('message', (data) => {
      const message = JSON.parse(data.toString('utf8'));
      const waiter = waiters.shift();
      if (waiter) {
        waiter(message);
      } else {
        queue.push(message);
      }
    });

    socket.nextMessage = (timeoutMs = 2000) => {
      if (queue.length) {
        return Promise.resolve(queue.shift());
      }
      return new Promise((resolveMessage, rejectMessage) => {
        const timer = setTimeout(() => {
          rejectMessage(new Error('timed out waiting for ws message'));
        }, timeoutMs);
        waiters.push((message) => {
          clearTimeout(timer);
          resolveMessage(message);
        });
      });
    };

    socket.once('open', () => resolve(socket));
    socket.once('error', reject);
  });
}

function startServer(t) {
  const server = createApp({ distDir: '/nonexistent-travgame-dist' });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      t.after(() => {
        server.closeAllConnections?.();
        server.close();
      });
      resolve(server);
    });
  });
}

test('health endpoint responds', async (t) => {
  const server = await startServer(t);
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.service, 'travgame-server');
});

test('websocket echo room broadcasts to connected clients', async (t) => {
  const server = await startServer(t);
  const sockets = [];
  t.after(() => {
    for (const socket of sockets) socket.terminate();
  });
  const { port } = server.address();
  const url = `ws://127.0.0.1:${port}/ws`;

  const a = await openSocket(url);
  sockets.push(a);
  assert.equal((await a.nextMessage()).type, 'welcome');

  const b = await openSocket(url);
  sockets.push(b);
  assert.equal((await b.nextMessage()).type, 'welcome');

  const echoA = a.nextMessage();
  const echoB = b.nextMessage();
  a.send(JSON.stringify({ type: 'hello', text: 'trav' }));
  const [fromA, fromB] = await Promise.all([echoA, echoB]);
  assert.equal(fromA.type, 'echo');
  assert.deepEqual(fromA.payload, { type: 'hello', text: 'trav' });
  assert.deepEqual(fromB.payload, { type: 'hello', text: 'trav' });
});

test('rejects non-JSON websocket payloads without closing', async (t) => {
  const server = await startServer(t);
  const sockets = [];
  t.after(() => {
    for (const socket of sockets) socket.terminate();
  });
  const { port } = server.address();
  const socket = await openSocket(`ws://127.0.0.1:${port}/ws`);
  sockets.push(socket);
  assert.equal((await socket.nextMessage()).type, 'welcome');

  const reply = socket.nextMessage();
  socket.send('not-json');
  const error = await reply;
  assert.equal(error.type, 'error');
  assert.equal(error.error, 'invalid_json');
});
