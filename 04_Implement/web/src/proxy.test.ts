import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { expect, it } from "vitest";
import { config } from "./proxy";

const goesThrough = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

it("checks who asks for a page or changes something, but not what an open app asks every few seconds", () => {
  for (const url of ["/", "/timer", "/api/timer", "/api/timer/partner", "/api/timer/together/ask"]) expect(goesThrough(url), url).toBe(true);
  for (const url of ["/api/timer/together", "/api/timer/together?stamp=1", "/icons/icon-192.png"]) expect(goesThrough(url), url).toBe(false);
});
