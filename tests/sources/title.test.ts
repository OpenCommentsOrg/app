import { describe, expect, it } from "vitest";
import { truncateSourceTitle } from "@/lib/sources/title";

describe("truncateSourceTitle", () => {
  it("keeps short titles unchanged", () => {
    expect(truncateSourceTitle("A short title", 34)).toBe("A short title");
  });

  it("shortens long titles at a word boundary and adds three dots", () => {
    expect(truncateSourceTitle("Your application works perfectly in development until production", 34))
      .toBe("Your application works...");
  });

  it("normalizes whitespace before measuring", () => {
    expect(truncateSourceTitle("  One   useful   title  ", 40)).toBe("One useful title");
  });
});
