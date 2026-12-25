# Source map · @fjell/client-api 5.1.1

Resolve `@fjell/client-api` in the consuming workspace. Check the exact export map, declarations and ESM entry point before generating an import.

## Start here

- [`createCItemApi`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/src/CItemAPI.ts#L90) · declaration

Use the contained client with an injected HTTP API at a local origin. Observe the actual path and query. Confirm that a reversed parent chain is rejected before the HTTP boundary.

Use these anchors to inspect the declarations and the relevant examples in a single revision. A file path is a reference for reading source. It does not grant a supported deep import. Confirm argument and return types before editing the caller.

## Read a check before implementing

- [`explicit contained routes`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts#L20)
- [`accepts the decimal URL spelling of a numeric location without accepting a padded ID`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts#L29)
- [`uses exact aliases, escapes each identifier, and keeps numeric zero`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts#L38)
- [`rejects reversed locations for both item and collection calls before any HTTP request`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts#L46)
- [`cannot override an owner through separate create or upsert locations`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts#L57)
- [`defineContainedRoute`](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts#L68)

The [reference file](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts) comes from `909c7fca8fa71bfd693d19b18484853b4b462881`. Its SHA-256 is `7fe7dce34b89e9fec811bbb6fbcd7ff2c55e0bb7661810b42607044cc90815c6`. Compare the complete file at that commit with the recorded bytes if there is a version discrepancy.

## Catch the wrong result

Make the response carry the key of a different account. Require rejection at the client boundary before state or cache changes.

[Run the source checks](verify.md) · [Plan an integration](use.md)
