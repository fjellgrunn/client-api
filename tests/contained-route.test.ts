import { HttpApi } from '@fjell/http-api';
import { ComKey, Item, LocKeyArray } from '@fjell/types';
import { describe, expect, it, vi } from 'vitest';
import { createCItemApi, defineContainedRoute } from '../src/index.js';

type Goal = Item<'goal', 'player', 'team'>;
const loc: LocKeyArray<'player', 'team'> = [{ kt: 'player', lk: 0 }, { kt: 'team', lk: 'A/B' }];
const key: ComKey<'goal', 'player', 'team'> = { kt: 'goal', pk: 'o?1', loc };

function fixture() {
  const httpGet = vi.fn().mockResolvedValue({ key });
  const httpPost = vi.fn().mockResolvedValue({ key });
  const httpPut = vi.fn().mockResolvedValue({ key });
  const http = { httpGet, httpPost, httpPut } as Partial<HttpApi> as HttpApi;
  const client = createCItemApi<Goal, 'goal', 'player', 'team'>(http, 'goal',
    ['squads', 'athletes', 'scores'], { parentTypes: ['player', 'team'] });
  return { client, httpGet, httpPost, httpPut };
}

describe('explicit contained routes', () => {
  it.each([{ parents: void 0 }, { parents: [{ kt: 'player', lk: 0 }, { kt: 'team', lk: 'B' }] }])(
    'reports an absent or mismatched created parent as unknown after a single POST (%j)', async ({ parents }) => {
      const { client, httpPost } = fixture();
      httpPost.mockResolvedValue({ key: { ...key, loc: parents } });
      await expect(client.create({}, { locations: loc })).rejects.toMatchObject({ outcome: 'unknown' });
      expect(httpPost).toHaveBeenCalledOnce();
    });

  it('accepts the decimal URL spelling of a numeric location without accepting a padded ID', async () => {
    const { client, httpPost } = fixture();
    const reply = (lk: string) => ({ key: { ...key, loc: [{ kt: 'player', lk }, loc[1]] } });
    httpPost.mockResolvedValueOnce(reply('0')).mockResolvedValueOnce(reply('00'));
    await expect(client.create({}, { locations: loc })).resolves.toMatchObject(reply('0'));
    await expect(client.create({}, { locations: loc })).rejects.toMatchObject({ outcome: 'unknown' });
    expect(httpPost).toHaveBeenCalledTimes(2);
  });

  it('uses exact aliases, escapes each identifier, and keeps numeric zero', async () => {
    const { client, httpGet, httpPost } = fixture();
    await client.get(key);
    await client.create({}, { locations: loc });
    expect(httpGet.mock.calls[0][0]).toBe('/squads/A%2FB/athletes/0/scores/o%3F1');
    expect(httpPost.mock.calls[0][0]).toBe('/squads/A%2FB/athletes/0/scores');
  });

  it('rejects reversed locations for both item and collection calls before any HTTP request', async () => {
    const { client, httpGet, httpPost } = fixture();
    const reversed = JSON.parse(JSON.stringify([...loc].reverse()));
    await expect(client.get({ ...key, loc: reversed })).rejects.toThrow(/parent/i);
    await expect(client.all({}, reversed)).rejects.toThrow(/parent/i);
    await expect(client.find('scoring', {}, reversed)).rejects.toThrow(/parent/i);
    await expect(client.create({}, { locations: reversed })).rejects.toThrow(/parent/i);
    expect(httpGet).not.toHaveBeenCalled();
    expect(httpPost).not.toHaveBeenCalled();
  });

  it('cannot override an owner through separate create or upsert locations', async () => {
    const { client, httpPost, httpPut } = fixture();
    const other: typeof loc = [loc[0], { kt: 'team', lk: 'B' }];
    // @ts-expect-error Also check invalid JavaScript inputs that supply both arguments.
    await expect(client.create({}, { key, locations: other })).rejects.toThrow(/conflict/i);
    await expect(client.upsert(key, {}, other)).rejects.toThrow(/conflict/i);
    expect(httpPost).not.toHaveBeenCalled();
    expect(httpPut).not.toHaveBeenCalled();
  });
});

describe('defineContainedRoute', () => {
  it('derives the cache coordinate and strict client from one definition', async () => {
    const route = defineContainedRoute(['goal', 'scores'], ['player', 'athletes'], ['team', 'squads']);
    const kta: ['goal', 'player', 'team'] = route.kta;
    expect(kta).toEqual(['goal', 'player', 'team']);
    const httpPost = vi.fn().mockResolvedValue({ key });
    const http = { httpPost } as Partial<HttpApi> as HttpApi;
    const client = route.createClient<Goal>(http);
    await client.create({}, { key });
    expect(httpPost.mock.calls[0][0]).toBe('/squads/A%2FB/athletes/0/scores');
    const other = defineContainedRoute(['goal', 'scores'], ['team', 'squads'], ['player', 'athletes']);
    // @ts-expect-error The immediate parent of a Goal must be a player.
    const reversed = other.createClient<Goal>(http);
    // @ts-expect-error The declared tuple also rejects reversed parents at the call site.
    await expect(reversed.create({}, { locations: loc })).rejects.toThrow(/parent/i);
    expect(httpPost).toHaveBeenCalledOnce();
  });

  it.each(['', '..', 'other/path', 'path#query', 'a?b'])('rejects invalid aliases (%s)', alias => {
    expect(() => defineContainedRoute(['player', alias], ['team', 'squads'])).toThrow(/alias/);
  });

  it('rejects malformed paths and ambiguous IDs before dispatch', async () => {
    const { client, httpGet, httpPut } = fixture();
    await expect(client.get({ ...key, kt: JSON.parse('"other"') })).rejects.toThrow(/type/i);
    await expect(client.get({ kt: 'goal', pk: 0 })).rejects.toThrow(/parent/i);
    for (const pk of ['.', '..', '', NaN, Infinity]) {
      await expect(client.get({ ...key, pk })).rejects.toThrow(/identifier/i);
    }
    await expect(client.update(key, { key: { ...key, pk: 'other' } })).rejects.toThrow(/conflict/i);
    expect(httpGet).not.toHaveBeenCalled();
    expect(httpPut).not.toHaveBeenCalled();
  });
});

it('uses a supplied composite key for both the body and the parent path', async () => {
  const { client, httpPost } = fixture();
  await expect(client.create({}, { key })).resolves.toMatchObject({ key });
  expect(httpPost).toHaveBeenCalledExactlyOnceWith(
    '/squads/A%2FB/athletes/0/scores', { key }, expect.anything());
});

it('uses a composite create key on the existing pathNames API without a separate locations option', async () => {
  const httpPost = vi.fn().mockResolvedValue({ key });
  const client = createCItemApi<Goal, 'goal', 'player', 'team'>(
    { httpPost } as Partial<HttpApi> as HttpApi, 'goal', ['squads', 'athletes', 'scores']);
  const simple = { ...key, loc: [loc[0], { kt: 'team' as const, lk: 'B' }] as typeof loc };
  httpPost.mockResolvedValue({ key: simple });
  await expect(client.create({}, { key: simple })).resolves.toMatchObject({ key: simple });
  expect(httpPost).toHaveBeenCalledExactlyOnceWith('/squads/B/athletes/0/scores', { key: simple }, expect.anything());
});
