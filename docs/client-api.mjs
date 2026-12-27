import { defineContainedRoute } from "@fjell/client-api";

const route = defineContainedRoute(
  ["entry", "entries"],
  ["statement", "statements"],
  ["account", "accounts"]
);
console.log(route.kta.join(" > "));
