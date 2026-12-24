// @vitest-environment node
import { getHttpApi, HttpApi } from '@fjell/http-api';
import { Item } from '@fjell/types';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { fetch } from 'undici';
import { expect, it, vi } from 'vitest';
import { createPItemApi, CreateReplayRequest } from '../../src/index.js';

it('reconciles a dropped connection with the original key over HTTP', async () => {
  const committed = new Map<string, { match: string; pk: number }>();
  const ids: string[] = [];
  const server = createServer(async (req, res) => {
    const id = req.headers['idempotency-key'];
    if (typeof id !== 'string' || req.headers.authorization !== 'Bearer local-test') {
      res.writeHead(401).end();
      return;
    }
    const actor = 'local-member';
    let body = '';
    for await (const chunk of req) body += chunk;
    const match = JSON.stringify([actor, req.method, req.url, body]);
    ids.push(id);
    const saved = committed.get(id);
    if (!saved) {
      committed.set(id, { match, pk: committed.size + 1 });
      req.socket.destroy();
      return;
    }
    if (saved.match !== match) {
      res.writeHead(409).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ key: { kt: 'team', pk: saved.pk }, ...JSON.parse(body) }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No test server address');
    const post = async (request: CreateReplayRequest) => {
      const response = await fetch(`http://127.0.0.1:${address.port}${request.path}`, {
        method: 'POST',
        headers: {
          'idempotency-key': request.requestId,
          authorization: 'Bearer local-test',
          'content-type': 'application/json'
        },
        body: request.body
      });
      if (!response.ok) throw Object.assign(new Error('Write rejected'), { status: response.status });
      return response.json();
    };
    const httpPost = vi.fn();
    const api = createPItemApi<Item<'team'> & { name: string }, 'team'>(
      { httpPost } as Partial<HttpApi> as HttpApi, 'team', 'teams', {
        createReplay: { post, currentActor: () => 'local-member', requestId: () => 'create-1' },
        writeRetryConfig: { maxRetries: 1, initialDelayMs: 1 }
      });
    await expect(api.create({ name: 'A' })).resolves.toMatchObject({ key: { pk: 1 } });
    expect(ids).toEqual(['create-1', 'create-1']);
    const same = await Promise.all([api.create({ name: 'A' }), api.create({ name: 'A' })]);
    expect(same.map(item => item.key.pk)).toEqual([1, 1]);
    await expect(api.create({ name: 'B' })).rejects.toMatchObject({ status: 409 });
    expect(ids).toHaveLength(5);
    expect(committed.size).toBe(1);
    expect(httpPost).not.toHaveBeenCalled();
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

it('sends an options-only primary key inside the JSON item and preserves zero over HTTP', async () => {
  const bodies: unknown[] = [];
  const server = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/teams') {
      res.writeHead(404).end();
      return;
    }
    let json = '';
    for await (const chunk of req) json += chunk;
    const body = JSON.parse(json);
    bodies.push(body);
    res.writeHead(201, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ...body, key: body.key ?? { kt: 'team', pk: 99 } }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  vi.stubGlobal('fetch', fetch);
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No test server address');
    const http = getHttpApi({
      config: { url: `http://127.0.0.1:${address.port}`, clientName: 'keyed-create', requestCredentials: 'omit' },
      populateAuthHeader: async () => {},
      uploadAsyncFile: async () => { throw new Error('Unexpected file upload'); }
    });
    type Team = Item<'team'> & { name: string };
    const team = createPItemApi<Team, 'team'>(http, 'team', 'teams');
    const key = { kt: 'team' as const, pk: 0 };
    const input = Object.freeze({ name: 'Storm' });
    const [result] = await Promise.allSettled([team.create(input, { key })]);
    expect(bodies).toEqual([{ name: 'Storm', key }]);
    expect(result).toMatchObject({ status: 'fulfilled', value: { name: 'Storm', key } });
    expect(input).toEqual({ name: 'Storm' });
  } finally {
    vi.unstubAllGlobals();
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
