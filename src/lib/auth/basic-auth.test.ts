// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isAuthorized, parseBasicAuth } from "./basic-auth";

const encode = (raw: string) =>
  `Basic ${Buffer.from(raw, "utf8").toString("base64")}`;

const expected = { user: "pelita", password: "rahasia-123" };

describe("parseBasicAuth", () => {
  it("returns user and password from a valid header", () => {
    expect(parseBasicAuth(encode("pelita:rahasia-123"))).toEqual({
      user: "pelita",
      password: "rahasia-123",
    });
  });

  it("returns null when the header is missing", () => {
    expect(parseBasicAuth(null)).toBeNull();
  });

  it("returns null for a non-Basic scheme", () => {
    expect(parseBasicAuth("Bearer abc.def")).toBeNull();
  });

  it("returns null when the decoded value has no colon", () => {
    expect(parseBasicAuth(encode("pelita"))).toBeNull();
  });

  it("returns null when the credentials part is empty", () => {
    expect(parseBasicAuth("Basic ")).toBeNull();
  });

  // corner cases
  it("splits on the first colon so passwords may contain colons", () => {
    expect(parseBasicAuth(encode("pelita:a:b:c"))).toEqual({
      user: "pelita",
      password: "a:b:c",
    });
  });

  it("accepts the scheme case-insensitively and trims extra spaces", () => {
    const token = Buffer.from("pelita:x").toString("base64");
    expect(parseBasicAuth(`  basic   ${token}  `)).toEqual({
      user: "pelita",
      password: "x",
    });
  });

  it("decodes UTF-8 credentials", () => {
    expect(parseBasicAuth(encode("pelita:kopi☕"))).toEqual({
      user: "pelita",
      password: "kopi☕",
    });
  });
});

describe("isAuthorized", () => {
  it("accepts matching credentials", () => {
    expect(isAuthorized(encode("pelita:rahasia-123"), expected)).toBe(true);
  });

  it("rejects a wrong password", () => {
    expect(isAuthorized(encode("pelita:salah"), expected)).toBe(false);
  });

  it("rejects a wrong user", () => {
    expect(isAuthorized(encode("admin:rahasia-123"), expected)).toBe(false);
  });

  it("rejects a missing header", () => {
    expect(isAuthorized(null, expected)).toBe(false);
  });

  // corner cases
  it("rejects a password that only differs in length (prefix)", () => {
    expect(isAuthorized(encode("pelita:rahasia-12"), expected)).toBe(false);
  });

  it("fails closed when the expected user is not configured", () => {
    expect(
      isAuthorized(encode(":rahasia-123"), { user: "", password: "rahasia-123" }),
    ).toBe(false);
  });

  it("fails closed when the expected password is not configured", () => {
    expect(isAuthorized(encode("pelita:"), { user: "pelita", password: undefined })).toBe(
      false,
    );
  });
});
