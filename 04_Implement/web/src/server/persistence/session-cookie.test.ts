import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import { AuthService } from "@/server/services/auth-service";
import { supabaseForRequest } from "./supabase-server";

type Cookie = { name: string; value: string; options?: object };
const jar = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "key";
  return { has: [] as Cookie[], sent: [] as Cookie[] };
});
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => jar.has,
    set: (name: string, value: string, options: object) => jar.sent.push({ name, value, options }),
  }),
}));

const user = { id: "00000000-0000-0000-0000-0000000000a1", aud: "authenticated", email: "one@test.local" };
const seconds = Math.floor(Date.now() / 1000);
const token = (exp: number) =>
  [{ alg: "HS256", typ: "JWT" }, { sub: user.id, exp }].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".") + ".c2lnbmVk";
const session = (exp: number) => ({ access_token: token(exp), refresh_token: "again", token_type: "bearer", expires_in: 3600, expires_at: exp, user });

beforeEach(() => {
  jar.has = [];
  jar.sent = [];
  // Supabase Auth: a new session for a code or an old session, and the user of a token.
  vi.stubGlobal("fetch", async (address: string | URL) => Response.json(String(address).includes("/token?") ? session(seconds + 3600) : user));
});

it("signs in with a cookie that no script can read", async () => {
  jar.has = [{ name: "sb-test-auth-token-code-verifier", value: '"verifier"' }];
  await new AuthService(await supabaseForRequest()).exchangeCode("code");
  expect(jar.sent.find((c) => c.name === "sb-test-auth-token")?.value).toMatch(/^base64-/);
  for (const { options } of jar.sent) expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
});

it("turns a cookie from before into such a one when the session is renewed", async () => {
  const cookie = `sb-test-auth-token=${encodeURIComponent(JSON.stringify(session(seconds - 60)))}`;
  const answer = await proxy(new NextRequest("https://app.test/tasks", { headers: { cookie } }));
  expect(answer.headers.get("location")).toBeNull();
  expect(answer.headers.getSetCookie()).toEqual([expect.stringMatching(/^sb-test-auth-token=base64-.*; HttpOnly/)]);
});
