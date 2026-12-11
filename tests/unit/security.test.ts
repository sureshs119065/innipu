import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/validators/account";

describe("safeNext", () => {
  it("keeps normal same-site paths", () => {
    expect(safeNext("/account/orders")).toBe("/account/orders");
    expect(safeNext("/shop?x=1#top")).toBe("/shop?x=1#top");
  });
  it("rejects other sites", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "/\t/evil.com", "/\n/evil.com", "/\r/evil.com", "evil.com", ""]) {
      expect(safeNext(bad)).toBe("/account");
    }
  });
  it("uses the given fallback", () => expect(safeNext("//x.com", "/")).toBe("/"));
});
