# @fjell/client-api playbook

[@fjell/client-api@5.1.0](https://www.npmjs.com/package/@fjell/client-api/v/5.1.0) · [source v5.1.0](https://github.com/fjellgrunn/client-api/tree/909c7fca8fa71bfd693d19b18484853b4b462881) · [field guide](https://getfjell.com/client-api.html?language=typescript)

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

## 1. Decide before adding a dependency

Let application code request a complete key through an HTTP client instead of rebuilding routes in each view. Use a direct typed route for a single fixed endpoint if there are no shared Item operations or aliases.

Read the [decision record](https://getfjell.com/agents/client-api.json) or run `node src/cli.mjs explain client-api typescript` in [Navigator v0.2.0](https://github.com/fjellgrunn/navigator/tree/v0.2.0). The decision includes a proposed test. An adviser cannot certify the environment where your application will run.

## 2. Reproduce one behavior

Follow [the consumer run](usage.md). Match the package version, source SHA-256 and observation from `node scripts/run.mjs --json client-api` with the [pinned recipe](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/recipes.json). If the dependency tree differs, record it before changing any code.

The HTTP endpoint binds only to loopback. Its no-op authorization callback is specific to this synthetic fixture.

## 3. Check the source

Use Node.js 22.14+ or 24 in a fresh folder. The checked source revision is `909c7fca8fa71bfd693d19b18484853b4b462881`.

~~~sh
git clone --depth 1 --branch v5.1.0 https://github.com/fjellgrunn/client-api.git inspect-client-api
cd inspect-client-api
test "$(git rev-parse HEAD)" = "909c7fca8fa71bfd693d19b18484853b4b462881" || exit 1
npm ci
node node_modules/vitest/vitest.mjs run tests/contained-route.test.ts tests/Utilities.ordering.test.ts
~~~

This focused run passed **30 tests** on each of Node.js 22.24 and 24.24. The consumer above runs against npm. The tests here exercise a source checkout.

- [tests/contained-route.test.ts](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts)
- [tests/Utilities.ordering.test.ts](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/Utilities.ordering.test.ts)

## 4. Extend the exercise

Test the URL through the actual reverse proxy. Return a create response with the wrong parent. Treat the outcome as unknown and reconcile with the authorized owner before retrying.

This is a proposed application check. Record the setup, inputs, observations and any remaining differences. State whether the backing service was real, emulated or absent.
