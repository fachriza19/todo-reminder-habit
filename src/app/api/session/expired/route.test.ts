import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

function expire(cookie: string) {
  const req = new NextRequest("https://app.example.com/api/session/expired", {
    headers: { cookie },
  });
  return GET(req).headers.getSetCookie();
}

describe("GET /api/session/expired", () => {
  it("redirects to /login with the expired flag", () => {
    const req = new NextRequest("https://app.example.com/api/session/expired");
    const res = GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/login?expired=1");
  });

  // Browsers ignore a Set-Cookie for a __Secure- name unless it carries Secure,
  // so a bare delete leaves the stale cookie in place and the redirect loops.
  it("deletes __Secure- cookies with the Secure attribute", () => {
    const set = expire(
      "__Secure-better-auth.session_token=stale; __Secure-better-auth.session_data=x",
    );
    expect(set).toHaveLength(2);
    for (const header of set) {
      expect(header).toMatch(/^__Secure-better-auth\.session_(token|data)=;/);
      expect(header).toMatch(/;\s*Secure/i);
      expect(header).toMatch(/Path=\//);
      expect(header).toMatch(/Expires=Thu, 01 Jan 1970/);
    }
  });

  it("deletes plain (http) cookies and leaves unrelated cookies alone", () => {
    const set = expire("better-auth.session_token=stale; theme=dark");
    expect(set).toHaveLength(1);
    expect(set[0]).toMatch(/^better-auth\.session_token=;/);
  });
});
