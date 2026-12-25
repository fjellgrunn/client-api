[![Fjell Client API · TypeScript. Item operations over HTTP.](https://raw.githubusercontent.com/fjellgrunn/.github/852d51c72c2be6148576036a765d66b113c54f45/art/client-api.jpg)](https://getfjell.com/client-api.html?language=typescript)

[Field guide](https://getfjell.com/client-api.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-client-api) · [Connections](https://getfjell.com/architecture.html?language=typescript#part-client-api) · [For agents](https://getfjell.com/agents.html)

# @fjell/client-api

> Call an Item service from a client. Trace the full key into the request and make sure a failed write cannot be mistaken for success.

## Can an alias or slash change the owner in a URL?

**[@fjell/client-api@5.1.0](https://github.com/fjellgrunn/client-api/tree/909c7fca8fa71bfd693d19b18484853b4b462881) · Node.js 22 + 24**

One request preserved the slash and zero. Reversed parents never reached HTTP.

[Run the example](guide/usage.md) · [View source](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/examples/client-api.mts) · [Agent playbook](guide/playbooks.md) · [When to use it](guide/index.md)

The HTTP endpoint binds only to loopback. Its no-op authorization callback is specific to this synthetic fixture.

> The project notes below span earlier releases. Use the pinned example for a clean install.

HTTP client for Fjell operations.

## Installation

```bash
npm install @fjell/client-api @fjell/http-api @fjell/core
```

## Overview

`@fjell/client-api` provides HTTP client implementations for Fjell's Operations interface. It enables you to interact with Fjell-based APIs over HTTP using the same consistent interface as local operations.

## v4.5.0+ Breaking Changes

The `ClientApi` interface now directly extends `@fjell/core` Operations. This means:
- Consistent interface across all transport layers
- Better type safety
- Smaller bundle size
- Full compatibility with other Operations implementations

### Key Changes

1. **Core Operations Interface**: `ClientApi` now extends the core `Operations` interface
2. **Upsert Support**: Added missing `upsert` operation
3. **CreateOptions**: The `create` method now accepts `CreateOptions` for more flexibility
4. **Action Parameters**: Action methods now use `params` (OperationParams) instead of `body`

## Usage

### Basic Example

```typescript
import { createClientApi } from '@fjell/client-api';
import { HttpApi } from '@fjell/http-api';
import type { Item } from '@fjell/core';

// Define your item type
interface User extends Item<'user'> {
  name: string;
  email: string;
}

// Create HTTP API instance
const httpApi = new HttpApi({ baseUrl: 'https://api.example.com' });

// Create client API
const userApi = createClientApi<User, 'user'>(
  httpApi,
  'user',
  ['user']
);

// Use the operations
const users = await userApi.all({});
const user = await userApi.get({ kt: 'user', pk: 'user-123' });
const created = await userApi.create({ name: 'Alice', email: 'alice@example.com' });
const updated = await userApi.update({ kt: 'user', pk: 'user-123' }, { name: 'Alice Smith' });
```

### Contained Items

```typescript
import { createCItemApi } from '@fjell/client-api';

interface Comment extends Item<'comment', 'post'> {
  text: string;
  author: string;
}

const commentApi = createCItemApi<Comment, 'comment', 'post'>(
  httpApi,
  'comment',
  ['post', 'comment']
);

// Operations scoped to a specific location
const comments = await commentApi.all({}, [{ kt: 'post', lk: 'post-123' }]);
const comment = await commentApi.create(
  { text: 'Great post!', author: 'alice' },
  { locations: [{ kt: 'post', lk: 'post-123' }] }
);
```

### All Operations

The ClientApi implements all standard Operations:

- **CRUD**: `get`, `create`, `update`, `upsert`, `remove`
- **Query**: `all`, `one`, `find`, `findOne`
- **Actions**: `action`, `allAction`
- **Facets**: `facet`, `allFacet`

## Migration from v4.4.x

### Update Dependencies

```bash
npm install @fjell/core@latest @fjell/client-api@latest
```

### Code Changes

The API is mostly backward compatible. Key changes:

#### 1. Create Method Signature

```typescript
// Before (v4.4.x)
await api.create(item, locations);

// After (v4.5.0+) - still works
await api.create(item, { locations });

// New options
await api.create(item, { key: { kt: 'user', pk: 'custom-id' } });
```

When using `create(item, { key })`, the request JSON contains the nested
`key` property, including when `key.pk` is zero. A contained key supplies
the ordered parent locations for the URL. The server must support and
authorize client-supplied identifiers. A different returned identifier is
an uncertain outcome. Reconcile it before any further write.

#### 2. Action Parameters

```typescript
// Before (v4.4.x) - "body" parameter
await api.action(key, 'promote', { role: 'admin' });

// After (v4.5.0+) - "params" parameter (works the same)
await api.action(key, 'promote', { role: 'admin' });
```

#### 3. Upsert Operation

```typescript
// Now available
const user = await api.upsert(
  { kt: 'user', pk: 'user-123' },
  { name: 'Alice', email: 'alice@example.com' }
);
```

## Type Exports

```typescript
import type { 
  ClientApi,
  CItemApi,
  OperationParams,
  AffectedKeys,
  CreateOptions
} from '@fjell/client-api';
```

## Benefits

- **Consistent API**: Same Operations interface as `@fjell/lib`, `@fjell/lib-firestore`, etc.
- **Type Safety**: Full TypeScript support with generic types
- **Interchangeable**: Can be used anywhere that accepts Operations
- **HTTP Transport**: Built on `@fjell/http-api` for reliable HTTP communication

## Documentation

For detailed documentation, see:
- [API Reference](./docs/public/api-reference.md)
- [Examples](./examples/README.md)
- [Migration Guide](./MIGRATION_v3.md)

## License

Apache-2.0


## Safe creates and lost replies

`create()` and `HttpWrapper.post()` send a normal POST once, even when
`retryConfig` or `writeRetryConfig` allows retries. A timeout can occur **after**
commit. Catch `isCreateOutcomeUnknown(error)`, reconcile with the server using
a business identifier or `error.requestId` if present, and avoid starting a
second create until the outcome is known. HTTP conflicts remain conflicts.

A success response must contain a usable record identifier. Numeric zero
is valid. An absent identifier, a key that differs from the requested key,
or a mismatched parent path on a typed route leaves the outcome unknown.
Even with replay enabled the client never sends another POST to fix an
invalid response. Reconcile the original write first.

`readRetryConfig` overrides the shared retry settings on `get` and `find`.
`writeRetryConfig` overrides them on `update`, `remove` and replayable creates.
A zero limit disables retries. These options do not add retry loops to other
operations. Disable retries in proxies or custom HTTP clients for ordinary POSTs.

### Optional server-backed create replay

Only enable `createReplay` when the server atomically binds an ID to the
authenticated principal, operation, full resource path and exact JSON payload
and stores the resulting key in the same transaction as the write. Concurrent
duplicates must return the original result. Reusing an ID for a different
request must fail with HTTP 409. Keep that record for the full retry and
reconciliation window. A header alone cannot provide these guarantees.

```ts
const teams = createPItemApi<Team, "team">(http, "team", "teams", {
  readRetryConfig: { maxRetries: 3 },
  writeRetryConfig: { maxRetries: 1 },
  createReplay: {
    currentActor: () => session.accountId,
    requestId: () => crypto.randomUUID(),
    async post({ requestId, path, body, actor }) {
      if (session.accountId !== actor) throw new Error("Session changed")
      const reply = await fetch(path, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "Idempotency-Key": requestId },
        body
      })
      if (!reply.ok) throw Object.assign(new Error("Create failed"), { status: reply.status })
      return reply.json()
    }
  }
})
```

This adapter **replaces** the ordinary HTTP POST and owns authentication,
headers, base URL and status handling. The server must derive the actor from
its credentials. The client freezes the request once per call, checks the
actor before retries and never falls back to a plain POST. Each new call
requests a new ID. Use a durable operation ID when resuming an existing write.

### One route for nested records

Declare each record type and its URL alias together, starting with the
item and moving up its parent chain. The types form the coordinate used
by the cache behind the React adapter.

```ts
import { defineContainedRoute } from "@fjell/client-api"
import { createCoordinate } from "@fjell/core"
import type { Item } from "@fjell/types"

type Goal = Item<"goal", "player", "team"> & { minute: number }
const goals = defineContainedRoute(
  ["goal", "scores"], ["player", "athletes"], ["team", "squads"]
)
const goalCoordinate = createCoordinate(goals.kta, [])
const goalClient = goals.createClient<Goal>(http)
const page = await goalClient.all({}, [
  { kt: "player", lk: 0 }, { kt: "team", lk: 7 }
])
// GET /squads/7/athletes/0/scores
```

The client checks the complete parent chain before dispatch, including IDs of
zero, and encodes every ID as one URL segment. Existing `createCItemApi` calls
can opt into the same checks by supplying `parentTypes` in immediate-parent-first
order with their existing root-first URL aliases. The server must still check
ownership and permissions independently.

A replay transport must return the created item's key and, for contained
items, the full parent path. If a response is invalid, the client stops
and marks the outcome unknown. A later refusal cannot rule out a previous
commit after a lost response. Reconcile with the original request ID.
