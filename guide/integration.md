# Connecting @fjell/client-api

Use the verified tag for reproduction. Recheck the version in `package.json` before applying this to a newer checkout.

## Where it fits

Let application code request a complete key through an HTTP client instead of rebuilding routes in each view. The host chooses the authenticated transport, allowed origin, deadlines and error policy. Check the actual response contract.

The [example](usage.md) makes one point observable. A contained client turns the nearest-parent-first key into a root-first route. The slash in a club name stays inside a single segment and zero remains visible. The client rejects reversed parents. The fixture refuses file uploads. Only one HTTP request reaches the server. The HTTP endpoint binds only to loopback. Its no-op authorization callback is specific to this synthetic fixture.

## Two connections to consider

| Neighbor | How the application uses it |
| --- | --- |
| [@fjell/http-api](https://getfjell.com/http-api.html?language=typescript) | Observe the exact URL and status code at the transport boundary. |
| [@fjell/cache](https://getfjell.com/cache.html?language=typescript) | Only cache a successful response once its complete key and authorized projection agree with the request. |

These are design choices. The actual direct Fjell relationships in the [release manifest](https://github.com/fjellgrunn/client-api/blob/909c7fca8fa71bfd693d19b18484853b4b462881/package.json) are listed below.

[@fjell/core](https://getfjell.com/core.html?language=typescript), [@fjell/http-api](https://getfjell.com/http-api.html?language=typescript), [@fjell/logging](https://getfjell.com/logging.html?language=typescript), [@fjell/registry](https://getfjell.com/registry.html?language=typescript), [@fjell/types](https://getfjell.com/types.html?language=typescript), [@fjell/validation](https://getfjell.com/validation.html?language=typescript).

## Try the boundary in your application

Return a sibling team’s key from a fake transport. Refuse to render the answer even though its local number is correct.

Check an outcome and its side effects separately. Keep the authorization decision with the application. [Read the related chapters](https://getfjell.com/books.html#route-api) or [run the focused checks](playbooks.md).
