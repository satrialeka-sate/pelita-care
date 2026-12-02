import { describe, expect, it } from "vitest";
import { maskNik, maskPhone } from "./mask";

// PRD 8.11: NIK and phone numbers show the first 4 and last 4 digits only.
// Masking happens on the server, so the full value never reaches the browser.

describe("maskNik", () => {
  it("keeps the first 4 and last 4 of 16 digits", () => {
    expect(maskNik("3171012345670042")).toBe("3171 •••• •••• 0042");
  });

  it("returns null for an empty NIK (field is optional)", () => {
    expect(maskNik(null)).toBeNull();
    expect(maskNik("")).toBeNull();
  });

  // corner case: a malformed or short value must not leak more than 4 digits
  it.each(["12345", "1234567"])("hides a short value entirely (%s)", (value) => {
    expect(maskNik(value)).toBe("••••");
  });

  it("never contains the middle 8 digits", () => {
    const masked = maskNik("9999012345678901")!;
    expect(masked).not.toContain("01234567");
    expect(masked.replace(/\D/g, "")).toHaveLength(8);
  });
});

describe("maskPhone", () => {
  it("keeps the first 4 and last 4 digits", () => {
    expect(maskPhone("081322102210")).toBe("0813 •••• 2210");
  });

  it("ignores spaces and dashes in older values", () => {
    expect(maskPhone("0813-2210 2210")).toBe("0813 •••• 2210");
  });

  it("returns null when there is no number", () => {
    expect(maskPhone(null)).toBeNull();
  });

  // type contract: a string in always gives a string out
  it("hides an empty string instead of returning null", () => {
    expect(maskPhone("")).toBe("••••");
  });

  it.each(["0812345", "0812"])("hides a number shorter than 8 digits entirely (%s)", (value) => {
    expect(maskPhone(value)).toBe("••••");
  });

  // boundary: exactly 8 digits would reveal every digit as 4 + 4
  it("hides an 8-digit number entirely instead of revealing all of it", () => {
    expect(maskPhone("08123456")).toBe("••••");
  });
});
