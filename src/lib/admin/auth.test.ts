import { describe, expect, it } from "vitest";
import { checkAdminAccess } from "./auth";

const basic = (user: string, password: string) => `Basic ${btoa(`${user}:${password}`)}`;

describe("checkAdminAccess", () => {
  it("is open in development when no password is set", () => {
    expect(checkAdminAccess(null, "", false)).toBe("ok");
  });

  it("is hidden in production when no password is set", () => {
    expect(checkAdminAccess(basic("admin", "anything"), "", true)).toBe("disabled");
  });

  it("accepts the right credentials", () => {
    expect(checkAdminAccess(basic("admin", "s3cret:with:colons"), "s3cret:with:colons", true)).toBe("ok");
  });

  it("challenges missing or wrong credentials", () => {
    expect(checkAdminAccess(null, "s3cret", true)).toBe("challenge");
    expect(checkAdminAccess("Bearer token", "s3cret", true)).toBe("challenge");
    expect(checkAdminAccess(basic("admin", "wrong"), "s3cret", true)).toBe("challenge");
    expect(checkAdminAccess(basic("root", "s3cret"), "s3cret", true)).toBe("challenge");
    expect(checkAdminAccess("Basic not-base64!!", "s3cret", true)).toBe("challenge");
  });
});
