import { HttpApi } from '@fjell/http-api';
import { Item } from '@fjell/types';
import { describe, expect, it, vi } from 'vitest';
import {
  ClientApiOptions, createCItemApi, createPItemApi,
  CreateReplayRequest, HttpWrapper, isCreateOutcomeUnknown
} from '../../src/index.js';

type Team = Item<'team'> & { name: string };
type Player = Item<'player', 'team', 'club'> & { name: string };
const team = { key: { kt: 'team' as const, pk: 1 }, name: 'A' };
const createTeam = (methods: Partial<HttpApi>, options?: ClientApiOptions) =>
  createPItemApi<Team, 'team'>(methods as HttpApi, 'team', 'teams', options);
const quick = { initialDelayMs: 1, maxRetries: 2 };
const locations = (club = 4) => [{ kt: 'team', lk: 0 }, { kt: 'club', lk: club }] satisfies
  [{ kt: 'team'; lk: number }, { kt: 'club'; lk: number }];

describe('write safety', () => {
  it.each([{}, { retryConfig: quick }, { writeRetryConfig: quick }, { retryConfig: { maxRetries: 0 } }])(
    'reports a lost response without replaying a committed POST (%j)', async options => {
      const commits: object[] = [];
      const handler = vi.fn();
      const httpPost = vi.fn(async (_path, data) => {
        commits.push(data);
        throw new Error('network timeout after commit');
      });
      const client = createTeam({ httpPost }, { ...options, errorHandler: handler });
      const [result] = await Promise.allSettled([client.create({ name: 'A' })]);
      expect(commits).toEqual([{ name: 'A' }]);
      expect(result.status).toBe('rejected');
      if (result.status !== 'rejected') throw new Error('Expected failure');
      expect(result.reason.message).toContain('network timeout');
      expect(isCreateOutcomeUnknown(result.reason)).toBe(true);
      expect(handler).toHaveBeenCalledWith(result.reason, expect.objectContaining({ outcome: 'unknown' }));
    });

  it('keeps safe GET retries independent of disabled write retries', async () => {
    const httpGet = vi.fn().mockRejectedValueOnce(new Error('network timeout')).mockResolvedValue(team);
    const httpDelete = vi.fn().mockRejectedValue(new Error('network timeout'));
    const api = createTeam({ httpGet, httpDelete }, {
      retryConfig: { maxRetries: 0 }, readRetryConfig: quick, writeRetryConfig: { maxRetries: 0 }
    });
    await expect(api.get(team.key)).resolves.toEqual(team);
    await expect(api.remove(team.key)).rejects.toThrow('timeout');
    expect(httpGet).toHaveBeenCalledTimes(2);
    expect(httpDelete).toHaveBeenCalledTimes(1);
  });

  it('honors a write-specific limit over the general retry policy', async () => {
    const httpDelete = vi.fn().mockRejectedValue(new Error('network timeout'));
    const api = createTeam({ httpDelete }, { retryConfig: quick, writeRetryConfig: { maxRetries: 0 } });
    await expect(api.remove(team.key)).rejects.toThrow('timeout');
    expect(httpDelete).toHaveBeenCalledTimes(1);
  });

  it('does not introduce another POST retry loop in the low-level wrapper', async () => {
    const httpPost = vi.fn().mockRejectedValue(new Error('network timeout'));
    const api = new HttpWrapper({ httpPost } as Partial<HttpApi> as HttpApi, { ...quick, shouldRetry: () => true });
    await expect(api.post('/teams', {})).rejects.toThrow();
    expect(httpPost).toHaveBeenCalledTimes(1);
  });

  it('preserves a definite server rejection', async () => {
    const error = Object.assign(new Error('duplicate'), { status: 409 });
    const api = createTeam({ httpPost: vi.fn().mockRejectedValue(error) });
    await expect(api.create({ name: 'A' })).rejects.toMatchObject({ status: 409 });
    expect(isCreateOutcomeUnknown(error)).toBe(false);
  });
});

describe('explicit server-backed replay', () => {
  it('uses the same actor, operation, parent, ID and immutable body and refuses conflicting reuse', async () => {
    const records = new Map<string, { fingerprint: string; key: number }>();
    const input = { name: 'Alex' };
    const path = locations();
    let authenticated = 'member-1';
    const post = vi.fn(async (req: CreateReplayRequest) => {
      expect(Object.isFrozen(req)).toBe(true);
      expect(req.actor).toBe(authenticated);
      expect(req.operation).toBe('create');
      const fingerprint = JSON.stringify([authenticated, req.operation, req.path, req.body]);
      const saved = records.get(req.requestId);
      if (!saved) {
        records.set(req.requestId, { fingerprint, key: records.size + 1 });
        input.name = 'Changed while waiting';
        path[0].lk = 20;
        throw new Error('network timeout after commit');
      }
      if (saved.fingerprint !== fingerprint) {
        throw Object.assign(new Error('conflict'), { status: 409 });
      }
      return { ...JSON.parse(req.body), key: { kt: 'player', pk: saved.key, loc: locations() } };
    });
    const requestId = vi.fn(() => 'event-73');
    const httpPost = vi.fn();
    const client = createCItemApi<Player, 'player', 'team', 'club'>(
      { httpPost } as Partial<HttpApi> as HttpApi, 'player', ['clubs', 'teams', 'players'],
      { createReplay: { currentActor: () => authenticated, requestId, post }, writeRetryConfig: quick });
    const player = await client.create(input, { locations: path });
    expect(player).toMatchObject({ key: { pk: 1 }, name: 'Alex' });
    expect(requestId).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0][0]).toMatchObject({ requestId: 'event-73', path: '/clubs/4/teams/0/players' });
    expect(post.mock.calls[0][0]).toEqual(post.mock.calls[1][0]);
    await expect(client.create({ name: 'New' }, { locations: locations() })).rejects.toMatchObject({ status: 409 });
    await expect(client.create({ name: 'Alex' }, { locations: locations(7) })).rejects.toMatchObject({ status: 409 });
    authenticated = 'member-2';
    await expect(client.create({ name: 'Alex' }, { locations: locations() })).rejects.toMatchObject({ status: 409 });
    expect(post).toHaveBeenCalledTimes(5);
    expect(httpPost).not.toHaveBeenCalled();
    expect(records.size).toBe(1);
  });

  it('stops replay when the authenticated actor changes while awaiting a reply', async () => {
    let actor = 'a';
    const post = vi.fn(async () => {
      actor = 'b';
      throw new Error('network timeout');
    });
    const api = createTeam({}, {
      createReplay: { currentActor: () => actor, requestId: () => 'r1', post }, writeRetryConfig: quick
    });
    await expect(api.create({ name: 'A' })).rejects.toMatchObject({
      requestId: 'r1', outcome: 'unknown', message: 'network timeout'
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it.each([['', 'r1'], ['a', ' ']])('rejects missing actor or request ID before sending', async (actor, id) => {
    const post = vi.fn();
    const httpPost = vi.fn();
    const api = createTeam({ httpPost }, { createReplay: { currentActor: () => actor, requestId: () => id, post } });
    await expect(api.create({ name: 'A' })).rejects.toThrow(/actor|request ID/);
    expect(post).not.toHaveBeenCalled();
    expect(httpPost).not.toHaveBeenCalled();
  });
});

describe('ambiguous outcomes', () => {
  const actor = () => 'reader';
  const requestId = () => 'req-123';
  const replay = (post: (request: CreateReplayRequest) => Promise<unknown>, currentActor = actor) =>
    createTeam({}, { createReplay: { post, currentActor, requestId }, writeRetryConfig: quick });

  it('checks the caller-supplied body key on replay and never resends a wrong response', async () => {
    const post = vi.fn().mockResolvedValue(team);
    const key = { kt: 'team' as const, pk: 0 };
    await expect(replay(post).create({ key })).rejects.toMatchObject({ outcome: 'unknown', requestId: 'req-123' });
    expect(post).toHaveBeenCalledOnce();
  });

  it('rejects disagreeing body and option keys before sending', async () => {
    const post = vi.fn().mockResolvedValue(team);
    await expect(replay(post).create({ key: { kt: 'team', pk: 0 } }, { key: team.key })).rejects.toThrow(/conflict/i);
    expect(post).not.toHaveBeenCalled();
  });

  it('keeps non-Error transport rejections reconcilable without mutating the rejection', async () => {
    const error = { context: { operation: 'create' }, message: 'no response' };
    const post = vi.fn().mockRejectedValue(error);
    const result = await replay(post).create({}).catch(e => e);
    expect(isCreateOutcomeUnknown(result)).toBe(true);
    expect(result).toMatchObject({ message: 'no response', requestId: 'req-123', cause: error });
    expect(error).not.toHaveProperty('outcome');
    expect(post).toHaveBeenCalledOnce();
  });

  it.each([{ key: { kt: 'team' } }, { key: { kt: 'team', pk: '' } }, { key: { kt: 'team', pk: null } }])(
    'reports an invalid plain POST response as unknown without another write (%j)', async result => {
      const httpPost = vi.fn().mockResolvedValue(result);
      await expect(createTeam({ httpPost }).create({})).rejects.toMatchObject({ outcome: 'unknown' });
      expect(httpPost).toHaveBeenCalledOnce();
    });

  it('accepts zero in a plain POST response', async () => {
    const httpPost = vi.fn().mockResolvedValue({ key: { kt: 'team', pk: 0 } });
    await expect(createTeam({ httpPost }).create({})).resolves.toMatchObject({ key: { pk: 0 } });
    expect(httpPost).toHaveBeenCalledOnce();
  });

  it('preserves the first ambiguity when a retry gets a definite refusal', async () => {
    const post = vi.fn().mockRejectedValueOnce(new Error('timeout'))
      .mockRejectedValueOnce(Object.assign(new Error('timeout in request'), { status: 403 }));
    await expect(replay(post).create({})).rejects.toMatchObject({ outcome: 'unknown', requestId: 'req-123', status: 403 });
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('preserves the original failure when the actor can no longer be resolved', async () => {
    const post = vi.fn().mockRejectedValue(new Error('network timeout'));
    const currentActor = vi.fn().mockReturnValueOnce('reader').mockImplementation(() => { throw new Error('signed out'); });
    await expect(replay(post, currentActor).create({})).rejects.toMatchObject({
      outcome: 'unknown', requestId: 'req-123', message: 'network timeout'
    });
    expect(post).toHaveBeenCalledOnce();
  });

  it('does not resend a response that failed local validation', async () => {
    const post = vi.fn().mockResolvedValue({ key: { kt: 'team' } });
    await expect(replay(post).create({})).rejects.toMatchObject({ outcome: 'unknown' });
    expect(post).toHaveBeenCalledOnce();
  });

  it('keeps an immutable cause when an ambiguous failure cannot be annotated', async () => {
    const error = Object.freeze(Object.assign(new Error('timeout'), { context: {} }));
    const post = vi.fn().mockRejectedValue(error);
    const client = createTeam({}, { createReplay: { post, currentActor: actor, requestId },
      writeRetryConfig: { maxRetries: 0 } });
    await expect(client.create({})).rejects.toMatchObject({ outcome: 'unknown', requestId: 'req-123', cause: error });
    expect(post).toHaveBeenCalledOnce();
  });

  it.each([408, 429, 503])('can replay an idempotent request on %i', async status => {
    const post = vi.fn().mockRejectedValueOnce({ status }).mockResolvedValueOnce(team);
    await expect(replay(post).create({})).resolves.toEqual(team);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0][0]).toBe(post.mock.calls[1][0]);
  });

  it('does not classify a definite conflict as retryable based on its message', async () => {
    const post = vi.fn().mockRejectedValue({ status: 409, message: 'request timeout' });
    await expect(replay(post).create({})).rejects.toMatchObject({ status: 409 });
    expect(post).toHaveBeenCalledOnce();
  });

  it('rejects a non-JSON payload without sending', async () => {
    const post = vi.fn();
    await expect(replay(post).create({ toJSON: () => void 0 })).rejects.toThrow(/JSON/);
    expect(post).not.toHaveBeenCalled();
  });
});

it('serializes an explicit replay key without overwriting ordinary top-level fields', async () => {
  const key = { kt: 'team' as const, pk: 0 };
  const input = { name: 'Skis', pk: 'catalogue', kt: 'winter' };
  const post = vi.fn(async (request: CreateReplayRequest) => ({ ...JSON.parse(request.body), key }));
  const client = createTeam({}, { createReplay: { currentActor: () => 'staff', requestId: () => 'k1', post } });
  await expect(client.create(input, { key })).resolves.toMatchObject({ key });
  expect(post).toHaveBeenCalledOnce();
  expect(JSON.parse(post.mock.calls[0][0].body)).toEqual({ ...input, key });
});
