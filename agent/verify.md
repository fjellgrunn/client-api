# Verify @fjell/client-api 5.1.1

## Reproduce from source

[Baseline 5.1.0 at 909c7fca8fa7](https://github.com/fjellgrunn/client-api/tree/909c7fca8fa71bfd693d19b18484853b4b462881) · [Evidence file](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/tests/contained-route.test.ts)

Run source checks only from a clean, trusted checkout. An installed package may omit the test suite. The linked baseline predates this documentation package. Repeat the check on the installed version before claiming it passed there. Read the test file, fixtures, hooks and service requirements before running any commands. Installation may download dependencies and execute project build steps.

Use Node.js 24 and the source lockfile. Run npm test separately for broader coverage. Some full test scripts also run formatting or generate output.

```sh
npm ci
npx --no-install vitest run tests/contained-route.test.ts
```

## Test the consumer separately

The following is a proposed application exercise. The linked source check covers one part of the problem. It cannot certify the consuming application.

1. Use a recording transport. Issue a contained read where the account text includes a slash and the child number is 0. Verify the returned address.
2. **Observe success.** The transport receives one request with the slash encoded within one segment and the final zero preserved.
3. **Break one assumption.** Make the response carry the key of a different account. Require rejection at the client boundary before state or cache changes.
4. **Check the boundary.** The application owns the allowed origin, authentication, deadlines and retry policy. A URL builder cannot decide whether a write can be replayed.

Start with an assertion that fails for the intended reason. A missing tool, permission failure or skipped case cannot serve as that failure. Restore the correct implementation, repeat both checks and keep the failing fixture in the suite.

## Handoff

Return a sanitized method and path, transport count and the test for a conflicting response.

Record the revision, runtime, command, exit status and skipped services. Separate the observed baseline, the observed application result and what remains unverified. Stop when the version or surface differs from the one reviewed. Request an updated source reference before proceeding.

[Integration](use.md) · [Machine contract](../FJELL_AGENT.json)
