# @fjell/client-api

Builds a client for primary records and records with parent keys. It maps Item operations to HTTP requests and checks that returned keys match the requested type and location.

[npm 5.1.1](https://www.npmjs.com/package/@fjell/client-api/v/5.1.1) · [Release source](https://github.com/fjellgrunn/client-api/tree/e6d7a58e6adcdfca798a89830a6cc470ed3be672) · [Manifest](https://github.com/fjellgrunn/client-api/blob/e6d7a58e6adcdfca798a89830a6cc470ed3be672/package.json)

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

## Access Items over HTTP

Convert a key with nearest-parent-first locations into a root-first request. Verify that the response belongs to the requested record. Keep a summary view separate from a complete Item used for updates.

| API | Use |
| --- | --- |
| `createPItemApi` | Configure a client for records identified by a primary key. |
| `createCItemApi` | Add the location path for records whose IDs are unique only within a parent. |
| `isCreateOutcomeUnknown` | Check for a create whose outcome is uncertain. Reconcile with the server before retrying. |

A response with the right local ID can still have the wrong parent. Verify the complete key. After an ambiguous create failure, reconcile the server state before retrying.

## Application checks

Request A/0 and return B/0 from a fake transport. Reject the mismatched response. Exercise missing records, permission loss and a failed connection separately.

## Documentation

[API reference](https://getfjell.com/client-api.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-client-api) · [Dependencies](https://getfjell.com/architecture.html?language=typescript#part-client-api) · [Tests](https://getfjell.com/client-api.html?language=typescript#reference-check)

[Integration and tests](https://github.com/fjellgrunn/client-api/blob/working/docs/README.md) · [More examples](https://getfjell.com/example-node.html#sample-client-api) · [Agent guide](https://getfjell.com/agents.html#guide-client-api)
