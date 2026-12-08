import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it("keeps internal paths", () => {
    expect(safeRedirectPath("/contacts?tag=Board")).toBe("/contacts?tag=Board");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "contacts", "/a\nb", null])(
    "falls back for %j",
    (value) => {
      expect(safeRedirectPath(value)).toBe("/dashboard");
    },
  );
});
