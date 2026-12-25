# Can an alias or slash change the owner in a URL?

[@fjell/client-api@5.1.0](https://www.npmjs.com/package/@fjell/client-api/v/5.1.0) · [source v5.1.0](https://github.com/fjellgrunn/client-api/tree/909c7fca8fa71bfd693d19b18484853b4b462881) · [field guide](https://getfjell.com/client-api.html?language=typescript)

A contained client turns the nearest-parent-first key into a root-first route. The slash in a club name stays inside a single segment and zero remains visible. The client rejects reversed parents. The fixture refuses file uploads. Only one HTTP request reaches the server.

## Run with a checked lockfile

Use Node.js 22.14+ or 24. In a fresh parent directory run the following. The lab's checkout contains all sixteen exercises. The standalone variant below installs just this example’s inputs.

~~~sh
git clone --depth 1 --branch v0.1.0 https://github.com/fjellgrunn/example-node.git fjell-node-lab
cd fjell-node-lab
node scripts/run.mjs --describe client-api
npm ci
npm test
node scripts/run.mjs --json client-api
~~~

Look for this observation in the JSON result.

> One request preserved the slash and zero. Reversed parents never reached HTTP.

The HTTP endpoint binds only to loopback. Its no-op authorization callback is specific to this synthetic fixture.

## Run only this program

Start in a new empty directory outside the lab. Save the following as `package.json`. Keep the resulting lockfile for a repeatable run. It pins transitive versions that can change on a new resolution.

~~~json
{
  "name": "club-client-api",
  "private": true,
  "type": "module",
  "version": "0.0.0",
  "dependencies": {
    "@fjell/client-api": "5.1.0",
    "@fjell/types": "5.0.0",
    "@fjell/http-api": "5.0.1"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "@types/node": "22.20.8"
  }
}
~~~

Save [client-api.mts](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/examples/client-api.mts) alongside the manifest. This listing matches its source at `a67a9797ed28`.

~~~ts
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { createCItemApi } from "@fjell/client-api";
import { getHttpApi } from "@fjell/http-api";
import type { ComKey, Item } from "@fjell/types";

const key: ComKey<"registration", "season", "team"> = {
  kt: "registration",
  pk: 0,
  loc: [
    { kt: "season", lk: 2026 },
    { kt: "team", lk: "North/South" },
  ],
};
const paths: string[] = [];
const service = createServer((req, res) => {
  paths.push(req.url ?? "");
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ key, shirt: 7 }));
});
service.listen(0, "127.0.0.1");
try {
  await once(service, "listening");
  const addr = service.address();
  assert.ok(addr && typeof addr !== "string");
  const transport = getHttpApi({
    config: {
      url: "http://127.0.0.1:" + addr.port,
      clientName: "cup",
      requestCredentials: "omit",
    },
    populateAuthHeader: async () => {},
    uploadAsyncFile: async () => {
      throw new Error("No uploads in this example");
    },
  });
  type Row = Item<"registration", "season", "team"> & { shirt: number };
  const roster = createCItemApi<Row, "registration", "season", "team">(
    transport,
    "registration",
    ["clubs", "seasons", "players"],
    { parentTypes: ["season", "team"] },
  );
  const row = await roster.get(key);
  assert.equal(row?.shirt, 7);
  const wrong = structuredClone(key);
  wrong.loc.reverse();
  await assert.rejects(roster.get(wrong), /parent/i);
  await assert.rejects(
    transport.uploadAsync("/clubs", "fixture.csv"),
    /No uploads in this example/,
  );
  assert.deepEqual(paths, ["/clubs/North%2FSouth/seasons/2026/players/0"]);
  console.log(
    "One request preserved the slash and zero. Reversed parents never reached HTTP.",
  );
} finally {
  service.close();
  service.closeAllConnections();
}
~~~

The two compiler invocations check Bundler resolution and produce a NodeNext build. Check the audit output, including any advisories below the failure threshold.

~~~sh
npm install --package-lock-only
npm ci
npm ls --all
npm audit --audit-level=high
node node_modules/typescript/bin/tsc client-api.mts --strict --noUncheckedIndexedAccess --verbatimModuleSyntax --noEmitOnError --target ES2022 --types node --outDir build --noEmit --module ESNext --moduleResolution Bundler
node node_modules/typescript/bin/tsc client-api.mts --strict --noUncheckedIndexedAccess --verbatimModuleSyntax --noEmitOnError --target ES2022 --types node --outDir build --module NodeNext
node build/client-api.mjs
~~~

Both variants used synthetic data. The stand-alone program prints the observation above. [Try a related failure case](playbooks.md) or [review the integration](integration.md).
