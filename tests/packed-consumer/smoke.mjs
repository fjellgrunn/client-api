import assert from 'node:assert/strict';
import { createPItemApi } from '@fjell/client-api';
import { createPItemApi as browserCreatePItemApi } from '@fjell/client-api/browser';

assert.equal(createPItemApi, browserCreatePItemApi);
const person = { key: { kt: 'person', pk: 'alex' }, name: 'Alex Rivera' };
const requested = [];
const client = createPItemApi({
  httpGet: async path => {
    requested.push(path);
    return structuredClone(person);
  },
}, 'person', 'people');
assert.deepEqual(await client.get(person.key), person);
assert.deepEqual(requested, ['/people/alex']);
console.log('PACKED_SMOKE_COMPLETE');