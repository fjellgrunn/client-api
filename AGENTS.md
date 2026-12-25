# Working on @fjell/client-api

[@fjell/client-api@5.1.0](https://www.npmjs.com/package/@fjell/client-api/v/5.1.0) · [source v5.1.0](https://github.com/fjellgrunn/client-api/tree/909c7fca8fa71bfd693d19b18484853b4b462881) · [field guide](https://getfjell.com/client-api.html?language=typescript)

Let application code request a complete key through an HTTP client instead of rebuilding routes in each view.

**When to skip it.** Use a direct typed route for a single fixed endpoint if there are no shared Item operations or aliases.

## Before editing

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

1. Read the [local decision](guide/index.md) and [integration boundaries](guide/integration.md). Confirm the application's actual version and dependencies.
2. Start with the [consumer example](guide/usage.md). Can an alias or slash change the owner in a URL? Compare the program's last line with the expected observation.
3. Reproduce against the [focused source tests](guide/playbooks.md) and report the exact revision and Node version. Exercise any new behavior in the application as well as in the library.

The host chooses the authenticated transport, allowed origin, deadlines and error policy. Check the actual response contract.

## Evidence for the change

Return a sibling team’s key from a fake transport. Refuse to render the answer even though its local number is correct.

Include the failing assertion, the smallest change, the passing check and what remains unverified. Keep synthetic fixtures separate from customer data. If you only read the [machine-readable decision](https://getfjell.com/agents/client-api.json), label the result as a proposal.
