# @fjell/client-api in a team roster

[@fjell/client-api@5.1.0](https://www.npmjs.com/package/@fjell/client-api/v/5.1.0) · [source v5.1.0](https://github.com/fjellgrunn/client-api/tree/909c7fca8fa71bfd693d19b18484853b4b462881) · [field guide](https://getfjell.com/client-api.html?language=typescript)

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

## Can an alias or slash change the owner in a URL?

A contained client turns the nearest-parent-first key into a root-first route. The slash in a club name stays inside a single segment and zero remains visible. The client rejects reversed parents. The fixture refuses file uploads. Only one HTTP request reaches the server.

| Decision | Criterion |
| --- | --- |
| Choose this library | Let application code request a complete key through an HTTP client instead of rebuilding routes in each view. |
| Keep it simpler | Use a direct typed route for a single fixed endpoint if there are no shared Item operations or aliases. |
| Responsibility of the caller | The host chooses the authenticated transport, allowed origin, deadlines and error policy. Check the actual response contract. |

## Choose a starting point

- [Run one program](usage.md) from a clean consumer. Expected result — One request preserved the slash and zero. Reversed parents never reached HTTP.
- [Trace the interfaces](integration.md) to see what belongs in the surrounding application.
- [Check the source and plan a failure case](playbooks.md) against the verified release.
- [Read the field books](https://getfjell.com/books.html#route-api) · Which fields and identifiers should cross a public interface?

[Decision data](https://getfjell.com/agents/client-api.json) · [All sixteen exercises](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/recipes.json)
