# @fjell/client-api · Integration

Builds a client for primary records and records with parent keys. It maps Item operations to HTTP requests and checks that returned keys match the requested type and location.

[npm 5.1.1](https://www.npmjs.com/package/@fjell/client-api/v/5.1.1) · [Release source](https://github.com/fjellgrunn/client-api/tree/e6d7a58e6adcdfca798a89830a6cc470ed3be672) · [Manifest](https://github.com/fjellgrunn/client-api/blob/e6d7a58e6adcdfca798a89830a6cc470ed3be672/package.json)

[Run the example](https://github.com/fjellgrunn/client-api/blob/working/.github/README.md) · [Source](client-api.mjs)

## Access Items over HTTP

Convert a key with nearest-parent-first locations into a root-first request. Verify that the response belongs to the requested record. Keep a summary view separate from a complete Item used for updates.

| API | Use |
| --- | --- |
| `createPItemApi` | Configure a client for records identified by a primary key. |
| `createCItemApi` | Add the location path for records whose IDs are unique only within a parent. |
| `isCreateOutcomeUnknown` | Check for a create whose outcome is uncertain. Reconcile with the server before retrying. |

A response with the right local ID can still have the wrong parent. Verify the complete key. After an ambiguous create failure, reconcile the server state before retrying.

## Direct dependencies

Declared Fjell dependencies in the [release manifest](https://github.com/fjellgrunn/client-api/blob/e6d7a58e6adcdfca798a89830a6cc470ed3be672/package.json).

- [`@fjell/core`](https://getfjell.com/core.html?language=typescript) · `5.0.3`
- [`@fjell/http-api`](https://getfjell.com/http-api.html?language=typescript) · `5.0.2`
- [`@fjell/logging`](https://getfjell.com/logging.html?language=typescript) · `5.0.2`
- [`@fjell/registry`](https://getfjell.com/registry.html?language=typescript) · `5.0.3`
- [`@fjell/types`](https://getfjell.com/types.html?language=typescript) · `5.0.1`
- [`@fjell/validation`](https://getfjell.com/validation.html?language=typescript) · `5.0.3`

## Verify the release

1. Use an empty directory and the [example program](https://github.com/fjellgrunn/client-api/blob/working/docs/client-api.mjs). Check the output against the expected output.
2. Inspect the dependency tree with `npm ls @fjell/client-api` and confirm `5.1.1`. Match the installed version to the [release source](https://github.com/fjellgrunn/client-api/tree/e6d7a58e6adcdfca798a89830a6cc470ed3be672) before comparing behavior.
3. Request A/0 and return B/0 from a fake transport. Reject the mismatched response. Exercise missing records, permission loss and a failed connection separately.

## Define the order of a contained route

The first member is the record type. Its immediate parent follows. The client reverses the route aliases when building a root-first URL. Use createClient with an HTTP transport to send a request.

Save [client-api.mjs](https://github.com/fjellgrunn/client-api/blob/working/docs/client-api.mjs) in an empty directory. Run the following with Node.js 22.14+ or 24 and npm.

```sh
npm install --save-exact @fjell/client-api@5.1.1
node client-api.mjs
```

```js
import { defineContainedRoute } from "@fjell/client-api";

const route = defineContainedRoute(
  ["entry", "entries"],
  ["statement", "statements"],
  ["account", "accounts"]
);
console.log(route.kta.join(" > "));
```

Expected output

```text
entry > statement > account
```

## Related APIs

- [Scope and invalidate cached data](https://getfjell.com/cache.html?language=typescript)
- [Request and response handling](https://getfjell.com/http-api.html?language=typescript)
- [Resolve an operation by coordinate](https://getfjell.com/registry.html?language=typescript)
- [Key equality and store behavior](https://getfjell.com/core.html?language=typescript)
- [Selection and access checks](https://getfjell.com/graph.html?language=typescript)

[API reference](https://getfjell.com/client-api.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-client-api) · [Dependencies](https://getfjell.com/architecture.html?language=typescript#part-client-api) · [Tests](https://getfjell.com/client-api.html?language=typescript#reference-check)

<details>
<summary>Earlier API examples and project notes</summary>

## Installation

```bash
npm install @fjell/client-api
```

## Quick Start

```typescript
import { createPItemApi, createCItemApi } from '@fjell/client-api'

// Configure API endpoints
const apiConfig = {
  baseUrl: 'https://api.example.com',
  headers: { 'Authorization': 'Bearer token' }
}

// Create Primary Item API (independent entities)
const userApi = createPItemApi<User, 'user'>('user', ['users'], apiConfig)

// Create Contained Item API (hierarchical entities)
const taskApi = createCItemApi<Task, 'task', 'user'>('task', ['users', 'tasks'], apiConfig)

// Basic operations
const users = await userApi.all(query)
const user = await userApi.create(userData)
const tasks = await taskApi.all(query, [userId]) // Location-based query
```

## Key Features

- **HTTP-based Operations**: Complete CRUD operations over HTTP
- **Type-safe APIs**: Full TypeScript support with generic type parameters
- **Hierarchical Data**: Support for nested resource relationships
- **Business Logic**: Actions and facets for complex operations
- **Authentication**: Built-in support for various auth patterns
- **Error Handling**: Comprehensive error handling and retry logic

## Architecture

The Client API is built around two main concepts:

### Primary Items (PItemApi)
Independent entities that exist at the top level of your API hierarchy. These represent resources that don't require parent context, such as Users, Products, or Organizations.

### Contained Items (CItemApi)
Entities that belong to parent resources and require location context. These represent hierarchical data like Tasks within Projects, OrderItems within Orders, or Comments within Posts.

This design mirrors RESTful API patterns while providing powerful abstractions for complex business operations.

## Core Concepts

### API Configuration
Configure your client with base URLs, authentication headers, and other options:

```typescript
const config = {
  baseUrl: 'https://api.example.com',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-token'
  },
  timeout: 5000
}
```

### Primary Item API
For independent resources:

```typescript
const userApi = createPItemApi<User, 'user'>('user', ['users'], config)

// CRUD operations
const users = await userApi.all()
const user = await userApi.get(userKey)
const newUser = await userApi.create({ name: 'John', email: 'john@example.com' })
const updatedUser = await userApi.update(userKey, { name: 'John Smith' })
await userApi.remove(userKey)
```

### Contained Item API
For hierarchical resources:

```typescript
const taskApi = createCItemApi<Task, 'task', 'user'>('task', ['users', 'tasks'], config)

// Operations with location context
const userTasks = await taskApi.all({}, [userId])
const task = await taskApi.get(taskKey)
const newTask = await taskApi.create({ title: 'Complete project' }, [userId])
```

### Actions and Facets
Execute business logic and retrieve analytics:

```typescript
// Actions - execute business operations
await userApi.action(userKey, 'activate', { reason: 'manual activation' })
await taskApi.action(taskKey, 'complete', { completedAt: new Date() })

// Facets - retrieve computed data and analytics
const userStats = await userApi.facet(userKey, 'activity-stats')
const taskMetrics = await taskApi.allFacet('completion-metrics', { period: 'monthly' })
```

## Examples

See the `/examples` directory for comprehensive usage patterns:

- **Simple Example**: Basic CRUD operations and client setup
- **Multi-Level Keys**: Complex hierarchical data with nested relationships
- **Enterprise Example**: Complete business application with e-commerce workflows

## TypeScript Support

The Client API is built with TypeScript-first design, providing:

- Full type safety for API operations
- Generic type parameters for custom data models
- Compile-time validation of API method signatures
- IntelliSense support for better developer experience

## Error Handling

Built-in error handling with detailed error information:

```typescript
try {
  const user = await userApi.get(userKey)
} catch (error) {
  console.error('API error:', error.message)
  // Handle specific error types
  if (error.status === 404) {
    // Handle not found
  } else if (error.status === 401) {
    // Handle authentication error
  }
}
```

## Advanced Features

### Authentication
Support for various authentication patterns including Bearer tokens, API keys, and custom headers.

### Request Configuration
Fine-tune requests with timeout settings, retry logic, and custom middleware.

### Response Processing
Automatic response parsing and error handling for consistent API interactions.

### Location-based Operations
Powerful location context system for hierarchical data operations.

## Contributing

This library is part of the Fjell ecosystem. For contributing guidelines and development setup, please refer to the main Fjell documentation.

## License

Licensed under Apache-2.0. See LICENSE file for details.

</details>
